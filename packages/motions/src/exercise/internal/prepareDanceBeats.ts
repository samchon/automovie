import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Read one-based dance beats in action seconds, including fractional beats.
 *
 * The first free beat follows one tempo span. A locked beat comes from the
 * first matching cue after entry. Exact locks subdivide each supplied interval.
 * Regularized locks and continuation beyond the last cue use the mean span.
 * A single usable cue for a single requested beat keeps the free tempo span.
 *
 * @param context The occurrence and its cue tracks.
 * @param bpm The free tempo, in beats per minute.
 * @param beats The number of beats requested by the figure.
 * @param lock The cue track and timing mode, when supplied.
 * @param exactByDefault Whether an unspecified lock mode keeps each cue time.
 * @returns The period, lead and beat reader.
 * @throws {AutoMovieMotionHumanRefusal} For a nonpositive tempo or interval,
 *   a count rounding below one, or too few cues to start the lock.
 */
export function prepareDanceBeats(
  context: IAutoMovieMotionHumanActionContext,
  bpm: number,
  beats: number,
  lock: IAutoMovieMotionHumanDance.IParams["lock"],
  exactByDefault: boolean = false,
): IAutoMovieMotionHumanDanceBeats {
  AutoMovieMotionHumanRefusal.Bound.above("bpm", bpm, 0, "beats per minute");
  AutoMovieMotionHumanRefusal.Bound.whole("count", beats);
  const locked: readonly number[] =
    lock === undefined
      ? []
      : context
          .cue(lock.of)
          .filter(
            (c: IAutoMovieScheduleCue): boolean =>
              c.name === (lock.event ?? "beat") &&
              c.time >= context.offset - 1e-9,
          )
          .slice(0, beats)
          // Cues rounded just below the boundary are on the start instant.
          .map((c: IAutoMovieScheduleCue): number =>
            Math.max(0, c.time - context.offset),
          );
  if (lock !== undefined && locked.length < Math.min(2, beats))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "lock",
      value: lock,
      feasible: null,
      reason: `the track ${lock.of} has ${locked.length} ${lock.event ?? "beat"} instants after the step starts, fewer than the ${Math.min(2, beats)} a tempo needs`,
      fix: "lock to a track with beats after the step's start, or give bpm instead",
    });
  // A single locked beat has no interval of its own, so it keeps the
  // tempo's: its offset from the start is a lead, not a period.
  const period: number =
    locked.length < 2
      ? AutoMovieMotionHumanPhases.beats(context, {
          source: { type: "tempo", bpm },
          count: 2,
        }).spans[0]!
      : (locked[locked.length - 1]! - locked[0]!) / (locked.length - 1);
  AutoMovieMotionHumanRefusal.Bound.above("beat interval", period, 0, "s");
  const lead: number = locked[0] ?? period;
  const exact: boolean =
    lock !== undefined &&
    (lock.mode === undefined ? exactByDefault : lock.mode === "exact");
  if (exact)
    for (let i: number = 1; i < locked.length; ++i)
      AutoMovieMotionHumanRefusal.Bound.above(
        "beat interval",
        locked[i]! - locked[i - 1]!,
        0,
        "s",
      );
  return {
    period,
    lead,
    count: beats,
    at: (k: number): number => {
      if (!exact || k < 1) return lead + (k - 1) * period;
      const index: number = Math.min(locked.length - 1, Math.floor(k - 1));
      const start: number = locked[index]!;
      const end: number = locked[index + 1] ?? start + period;
      return start + (end - start) * (k - 1 - index);
    },
  };
}
export namespace prepareDanceBeats {
  /* Prepare the inverse beat reader, in beats since the first cue. */
  export function progress(
    beats: IAutoMovieMotionHumanDanceBeats,
  ): (t: number) => number {
    const times: number[] = Array.from(
      { length: beats.count },
      (_: unknown, i: number): number => beats.at(i + 1),
    );
    const first: number = times[0]!;
    const last: number = times[times.length - 1]!;
    const segment: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        times.length,
        (i: number): number => times[i]!,
        "next",
      );
    // Each beat's own span to the next, read linearly.
    const along: ((value: number) => number)[] = times
      .slice(0, -1)
      .map(
        (from: number, i: number): ((value: number) => number) =>
          AutoMovieMotionHumanPhases.prepareProgress({
            from,
            to: times[i + 1]!,
            shape: "linear",
          }),
      );
    return (t: number): number => {
      if (t <= first) return (t - first) / beats.period;
      if (t >= last) return times.length - 1 + (t - last) / beats.period;
      const before: number = segment(t);
      return before + along[before]!(t);
    };
  }
}
