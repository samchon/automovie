import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * The beat clock every dance law shares: beat `k` at `lead + (k - 1) period`.
 * Unlocked, the period is `60 / bpm` and the lead one period; locked to a cue
 * track, the beats are the track's instants at or after the start, at their
 * mean interval, the first at the track's first beat. Exact mode keeps every
 * supplied cue on its own instant and subdivides each interval independently.
 * Parameter context: The action's context, read for its start and cue tracks.
 * Parameter bpm: The tempo when unlocked, beats per minute.
 * Parameter beats: How many beats.
 * Parameter lock: The cue track to lock to, if any.
 * Parameter exactByDefault: Whether a lock without an explicit mode is exact.
 * Returns: The period, the lead and the beat reader.
 * When the tempo is not positive, the count is not a
 * positive whole number, or the locked track has too few beats.
 */
export function prepareDanceBeats(
  context: Pick<IAutoMovieMotionHumanActionContext, PrepareDanceBeatsContext>,
  bpm: number,
  beats: number,
  lock: IAutoMovieMotionHumanDance.IParams["lock"],
  exactByDefault: boolean = false,
): IAutoMovieMotionHumanDanceBeats {
  AutoMovieMotionHumanRefusal.Bound.above("bpm", bpm, 0, "beats per minute");
  AutoMovieMotionHumanRefusal.Bound.whole("count", beats);
  const locked: readonly number[] | null =
    lock === undefined
      ? null
      : context
          .cue(lock.of)
          .filter(
            (c: IAutoMovieScheduleCue): boolean =>
              c.name === (lock.event ?? "beat") &&
              c.seconds >= context.start - 1e-9,
          )
          .slice(0, beats)
          // Cues rounded just below the boundary are on the start instant.
          .map((c: IAutoMovieScheduleCue): number =>
            Math.max(0, c.seconds - context.start),
          );
  if (
    lock !== undefined &&
    locked !== null &&
    locked.length < Math.min(2, beats)
  )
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
    locked === null || locked.length < 2
      ? 60 / bpm
      : (locked[locked.length - 1]! - locked[0]!) / (locked.length - 1);
  AutoMovieMotionHumanRefusal.Bound.above("beat interval", period, 0, "s");
  const lead: number = locked === null ? period : locked[0]!;
  const exact: boolean =
    locked !== null &&
    (lock?.mode === undefined ? exactByDefault : lock.mode === "exact");
  if (exact && locked !== null)
    for (let i: number = 1; i < locked.length; ++i)
      AutoMovieMotionHumanRefusal.Bound.above("beat interval", locked[i]! - locked[i - 1]!, 0, "s");
  return {
    period,
    lead,
    count: beats,
    at: (k: number): number => {
      if (!exact || locked === null || k < 1) return lead + (k - 1) * period;
      const index: number = Math.min(locked.length - 1, Math.floor(k - 1));
      const from: number = locked[index]!;
      const to: number = locked[index + 1] ?? from + period;
      return from + (to - from) * (k - 1 - index);
    },
  };
}

export namespace prepareDanceBeats {
  /* Prepare the inverse beat reader, in beats since the first cue. */
  export function progress(
    beats: IAutoMovieMotionHumanDanceBeats,
  ): (seconds: number) => number {
    const times: number[] = Array.from(
      { length: beats.count },
      (_: unknown, i: number): number => beats.at(i + 1),
    );
    const first: number = times[0]!;
    const last: number = times[times.length - 1]!;
    return (seconds: number): number => {
      if (seconds <= first) return (seconds - first) / beats.period;
      if (seconds >= last)
        return times.length - 1 + (seconds - last) / beats.period;
      let before: number = 0;
      let after: number = times.length - 1;
      while (after - before > 1) {
        const middle: number = Math.floor((before + after) / 2);
        if (seconds < times[middle]!) after = middle;
        else before = middle;
      }
      return (
        before +
        AutoMovieMotionHumanPhases.progress({
          value: seconds,
          from: times[before]!,
          to: times[after]!,
          shape: "linear",
        })
      );
    };
  }
}

/*
 * The alternatives of `PrepareDanceBeatsContext`'s site.
 */
type PrepareDanceBeatsContext = "cue" | "start";
