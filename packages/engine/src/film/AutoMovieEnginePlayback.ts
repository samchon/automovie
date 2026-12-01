import { IAutoMovieShot, IAutoMovieSequenceEntry } from "@automovie/interface";
import type {
  IAutoMovieClassifyPlaybackBoundary,
  IAutoMoviePlaybackEntry,
  IAutoMoviePlaybackLayer,
  IAutoMoviePlaybackSample,
  IAutoMoviePlaybackTimeline,
  IAutoMoviePreparePlaybackTimeline,
  IAutoMovieSequence,
} from "@automovie/interface";
import type { IPreparePlaybackTimelineExisting } from "./internal/IPreparePlaybackTimelineExisting";
import type { IPreparePlaybackTimelineFound } from "./internal/IPreparePlaybackTimelineFound";
import type { IPreparePlaybackTimelineShotByIdEntry } from "./internal/IPreparePlaybackTimelineShotByIdEntry";
import { playbackSampleAt } from "./internal/playbackSampleAt";
import { resumesShot } from "./internal/resumesShot";
import { seconds } from "./internal/seconds";
import { AutoMovieEngineEditorial } from "./AutoMovieEngineEditorial";

/** Prepare a playback timeline and read its entries, layers and boundaries. */
export namespace AutoMovieEnginePlayback {
  /**
   * Classify the edit relation between two output instants of one cut.
   *
   * Both instants resolve through the canonical playback mapping, so trims and
   * playback rates give each endpoint its retimed shot-local second, and an
   * instant on an entry's first output second belongs to that incoming entry.
   * One entry is continuous. A hard cut into the same shot at exactly the
   * source second where the previous entry stopped is a continuous seam. Every
   * other entry change, and any transition overlap at either instant, is a cut.
   * A declared break of that shot in `(before, after]` on its clock turns a
   * continuous relation into a discontinuity.
   *
   * @param props The cut, its layout, two output seconds and the deliberate
   *   breaks.
   * @returns The relation, with both shot clocks unless it is unavailable.
   */
  export function classifyAutoMoviePlaybackBoundary(
    props: IAutoMovieClassifyPlaybackBoundary.IProps,
  ): IAutoMovieClassifyPlaybackBoundary.IResult {
    const { sequence, timeline, before, after } = props;
    const entries: readonly IAutoMoviePlaybackEntry[] = timeline.entries;
    if (
      entries.length === 0 ||
      before < 0 ||
      after < before ||
      after >= timeline.runtime
    )
      return { success: false };

    const outgoing: IAutoMoviePlaybackEntry = playbackEntryAt(entries, before);
    const incoming: IAutoMoviePlaybackEntry = playbackEntryAt(entries, after);
    const first: IAutoMoviePlaybackSample = playbackSampleAt(
      sequence,
      entries,
      outgoing,
      before,
    );
    const second: IAutoMoviePlaybackSample = playbackSampleAt(
      sequence,
      entries,
      incoming,
      after,
    );
    const ends: IAutoMovieClassifyPlaybackBoundary.IEndpoints = {
      before: { entry: outgoing.entry, shot: first.shot, seconds: first.time },
      after: { entry: incoming.entry, shot: second.shot, seconds: second.time },
    };
    if (
      first.blend !== null ||
      second.blend !== null ||
      !(
        outgoing.entry === incoming.entry ||
        resumesShot(sequence.shots, outgoing, incoming)
      )
    )
      return { success: true, boundary: "cut", ...ends };

    const broken: boolean = (props.discontinuities ?? []).some(
      ({ shot, seconds }): boolean =>
        shot === first.shot && first.time < seconds && seconds <= second.time,
    );
    return {
      success: true,
      boundary: broken ? "discontinuity" : "continuous",
      ...ends,
    };
  }

  /**
   * A forward-only playback resolver for a non-decreasing query clock, turning
   * repeated random-access searches into one sweep over frames and entries.
   *
   * Entry starts never decrease for a sequence that passed `cutSequence`; a
   * transition as long as the previous entry's played span makes two adjacent
   * starts equal, and the timeline tiles `[0, runtime)` with no gaps. The
   * cursor advances while the next entry's `start <= seconds`, so among equal
   * starts it lands on the highest index, the last entry whose span contains
   * the instant, which is the same live entry {@link resolveFromTimeline}'s
   * binary search picks; both build the sample with {@link playbackSampleAt}, so
   * the samples are identical.
   *
   * The returned function keeps the live index between calls. Passing a time
   * earlier than the previous call does not move the cursor back and returns a
   * wrong sample; use {@link resolveFromTimeline} for random access.
   * `playbackFrameSamples` drives it once per output frame in order.
   *
   * @param sequence The sequence the timeline was built from.
   * @param timeline The timeline of `sequence`, from `sequenceTimeline`.
   * @returns A resolver from output seconds to the on-screen sample.
   */
  export function playbackCursor(
    sequence: IAutoMovieSequence,
    timeline: IAutoMoviePlaybackTimeline,
  ): (seconds: number) => IAutoMoviePlaybackSample {
    const entries: readonly IAutoMoviePlaybackEntry[] = timeline.entries;
    let live: number = 0;
    return (seconds: number): IAutoMoviePlaybackSample => {
      while (live + 1 < entries.length && entries[live + 1]!.start <= seconds)
        ++live;
      return playbackSampleAt(sequence, entries, entries[live]!, seconds);
    };
  }

  /**
   * Locate the last prepared playback entry starting at or before the output
   * second, or strictly before with `includeStart` false.
   *
   * A nonempty admitted layout has nondecreasing starts. Equal starts select
   * the latest entry, as the forward playback cursor does. Before the first
   * start, returns the first entry.
   */
  export function playbackEntryAt(
    entries: readonly IAutoMoviePlaybackEntry[],
    seconds: number,
    includeStart: boolean = true,
  ): IAutoMoviePlaybackEntry {
    let low: number = 0;
    let high: number = entries.length - 1;
    while (low < high) {
      const middle: number = Math.ceil((low + high) / 2);
      const start: number = entries[middle]!.start;
      if (start < seconds || (includeStart && start === seconds)) low = middle;
      else high = middle - 1;
    }
    return entries[low]!;
  }

  /**
   * The shot-local second an entry shows at an output second: its offset plus
   * its playback rate, 1 when omitted, times the output seconds since its
   * start.
   *
   * The map is affine and defined at any output second, so a caller may read an
   * entry's clock at sub-frame instants inside its span. It does not check that
   * the instant lies in the entry's span.
   *
   * @param entry An entry of a playback timeline.
   * @param seconds Output-clock seconds.
   * @returns Shot-local seconds.
   */
  export function playbackEntryTime(
    entry: IAutoMoviePlaybackEntry,
    seconds: number,
  ): number {
    return entry.offset + (seconds - entry.start) * (entry.playbackRate ?? 1);
  }

  /**
   * The whole film as one on-screen sample per output frame.
   *
   * There are `round(runtime × fps)` frames sampled at `i / fps`, the same
   * schedule as the render plan's frameTimes. For a feasible nonempty frame
   * population, the final scheduled instant precedes runtime up to floating
   * rounding. A render host drives its per-frame capture from this list: pose
   * the live shot's scene at `time`, blend the outgoing tail when a dissolve is
   * in flight, and write the frame. A non-positive `fps` throws an `Error`, and
   * {@link sequenceTimeline} throws for a sequence it cannot lay out, such as an
   * empty one or an unknown shot. Frame storage is uncapped; an excessive count
   * can exceed Array.from's allocation limits.
   *
   * @param sequence The cut to play.
   * @param shots The compiled shots the cut references.
   * @returns One sample per output frame, in frame order.
   */
  export function playbackFrameSamples(
    sequence: IAutoMovieSequence,
    shots: IAutoMovieShot[],
  ): IAutoMoviePlaybackSample[] {
    if (sequence.fps <= 0)
      throw new Error(`sequence fps must be > 0, but was ${sequence.fps}`);
    const timeline: IAutoMoviePlaybackTimeline = AutoMovieEngineEditorial.sequenceTimeline(
      sequence,
      shots,
    );
    const count: number = Math.round(timeline.runtime * sequence.fps);
    const cursor: (seconds: number) => IAutoMoviePlaybackSample = playbackCursor(
      sequence,
      timeline,
    );
    return Array.from(
      { length: count },
      (_: unknown, index: number): IAutoMoviePlaybackSample =>
        cursor(index / sequence.fps),
    );
  }

  /**
   * The shots a picture of a sequence draws at one output instant, outgoing
   * first, each with its compositing weight.
   *
   * The live entry and the sample are those `resolveFromTimeline` gives, so
   * they equal what `playbackCursor` gives in a forward sweep. Outside a
   * transition the live entry is drawn alone at weight 1. Inside one, with
   * `alpha` the sample's progress, the layers follow `IAutoMovieTransition`:
   *
   * - `crossDissolve`: the outgoing tail at `1 - alpha` and the live entry at
   *   `alpha`;
   * - `fade`: before the midpoint, the outgoing tail alone at `1 - 2 × alpha`;
   *   from the midpoint on, the live entry alone at `2 × alpha - 1`, so the
   *   midpoint itself is the live entry at weight 0, black.
   *
   * `1 - alpha` and `alpha` add to exactly 1 in binary64 for every `alpha` in
   * `[0, 1)`, which the dissolve compositor's complementary-weight check needs.
   * Each layer's time is its entry's clock at `seconds`. The precondition is
   * `resolveFromTimeline`'s: a timeline from a sequence that passed
   * `cutSequence`.
   *
   * @param sequence The cut the timeline was built from.
   * @param timeline The cut laid onto the output clock.
   * @param seconds Output-clock seconds.
   * @returns One or two new layers, outgoing first.
   */
  export function playbackLayersAt(
    sequence: IAutoMovieSequence,
    timeline: IAutoMoviePlaybackTimeline,
    seconds: number,
  ): IAutoMoviePlaybackLayer[] {
    const live: IAutoMoviePlaybackEntry = playbackEntryAt(
      timeline.entries,
      seconds,
    );
    const sample: IAutoMoviePlaybackSample = playbackSampleAt(
      sequence,
      timeline.entries,
      live,
      seconds,
    );
    function incoming(weight: number): IAutoMoviePlaybackLayer {
      return {
        entry: live.entry,
        shot: sample.shot,
        time: sample.time,
        weight,
        live: true,
      };
    }
    if (sample.blend === null) return [incoming(1)];
    const blend: IAutoMoviePlaybackSample.IBlend = sample.blend;
    function outgoing(weight: number): IAutoMoviePlaybackLayer {
      return {
        entry: live.entry - 1,
        shot: blend.shot,
        time: blend.time,
        weight,
        live: false,
      };
    }
    if (blend.kind === "crossDissolve")
      return [outgoing(1 - blend.alpha), incoming(blend.alpha)];
    return blend.alpha < 0.5
      ? [outgoing(1 - 2 * blend.alpha)]
      : [incoming(2 * blend.alpha - 1)];
  }

  /**
   * The layer a picture shows most of: the one with the larger weight among the
   * layers `playbackLayersAt` gives, the incoming live layer on a tie.
   *
   * Every per-frame record keyed to "the shot at this frame" follows it, so a
   * caption, a pose or a mask names the shot the picture shows: during a fade
   * the outgoing shot until the midpoint and the incoming one from it, during a
   * cross dissolve the outgoing shot before the midpoint and the incoming one
   * from it, and outside a transition the live shot.
   *
   * @param layers One or two layers of one instant, as `playbackLayersAt` gives
   *   them.
   * @returns The shown layer.
   * @throws When `layers` is empty.
   */
  export function playbackShownLayer(
    layers: readonly IAutoMoviePlaybackLayer[],
  ): IAutoMoviePlaybackLayer {
    let shown: IAutoMoviePlaybackLayer | undefined;
    for (const layer of layers)
      if (
        shown === undefined ||
        layer.weight > shown.weight ||
        (layer.weight === shown.weight && layer.live)
      )
        shown = layer;
    if (shown === undefined)
      throw new Error("playbackShownLayer: an instant draws at least one layer");
    return shown;
  }

  /**
   * Build a playback layout and the shot index shared by frame, event and
   * editorial marker consumers.
   *
   * The sequence must have passed cutSequence: source trims, playback rates and
   * output overlaps already fit their respective clocks. This preparation still
   * refuses empty cuts, duplicate supplied shot ids, missing referenced shots,
   * a first-entry transition and nondefault rates that cannot produce a
   * representable output interval. Extra supplied shots are indexed but do not
   * add playback entries.
   *
   * @returns The output-clock timeline and its unambiguous supplied-shot index.
   */
  export function preparePlaybackTimeline(
    sequence: IAutoMovieSequence,
    shots: readonly IAutoMovieShot[],
  ): IAutoMoviePreparePlaybackTimeline.IResult {
    if (sequence.shots.length === 0)
      throw new Error(`sequence "${sequence.id}" must contain at least one shot`);
    const shotById: Map<string, IPreparePlaybackTimelineShotByIdEntry> =
      new Map();
    shots.forEach((shot: IAutoMovieShot, index: number): void => {
      const existing: IPreparePlaybackTimelineExisting | undefined = shotById.get(
        shot.id,
      );
      if (existing !== undefined)
        throw new Error(
          `shot id "${shot.id}" is duplicated at shots[${index}].id; first declared at shots[${existing.index}].id`,
        );
      shotById.set(shot.id, { shot, index });
    });
    const entries: IAutoMoviePlaybackEntry[] = [];
    let cursor: number = 0;
    sequence.shots.forEach(
      (entry: IAutoMovieSequenceEntry, index: number): void => {
        if (index === 0 && entry.transition !== null)
          throw new Error(
            "sequence.shots[0].transition has nothing to transition from",
          );
        const found: IPreparePlaybackTimelineFound | undefined = shotById.get(
          entry.shot,
        );
        if (found === undefined)
          throw new Error(
            `sequence shot "${entry.shot}" at sequence.shots[${index}].shot was not provided`,
          );
        const rate: number =
          entry.playbackRate === undefined ? 1 : entry.playbackRate;
        const played: number =
          (entry.trim?.duration ?? found.shot.duration) / rate;
        const start: number = cursor - (entry.transition?.duration ?? 0);
        const end: number = start + played;
        if (rate !== 1 && (rate <= 0 || played <= 0 || end <= start))
          throw new Error(
            `sequence.shots[${index}].playbackRate must be positive and produce a representable output span`,
          );
        entries.push({
          entry: index,
          shot: entry.shot,
          start,
          played,
          offset: entry.trim?.start ?? 0,
          ...(rate === 1 ? {} : { playbackRate: rate }),
        });
        cursor = end;
      },
    );
    return { timeline: { entries, runtime: cursor }, shotById };
  }

  /**
   * What is on screen at one output second: the live entry's shot at its local
   * time and, inside that entry's incoming transition, the previous entry's
   * tail as the `blend` with incoming weight `alpha = elapsed / transition`.
   *
   * Returns `null` for an instant outside `[0, runtime)`, `NaN` included, where
   * there is no frame to draw. It builds the timeline on every call, which
   * suits random single-instant access such as interactive scrubbing; a whole
   * film builds one timeline and drives {@link playbackCursor} or
   * {@link resolveFromTimeline} from it instead. Throws what
   * {@link sequenceTimeline} throws for an empty sequence, a first-entry
   * transition, a missing shot or a duplicated shot id.
   *
   * @param sequence The cut, already accepted by `cutSequence`.
   * @param shots Every shot the cut references.
   * @param seconds Output-clock seconds.
   * @returns The on-screen sample, or `null` outside the runtime.
   */
  export function resolveSequencePlayback(
    sequence: IAutoMovieSequence,
    shots: IAutoMovieShot[],
    seconds: number,
  ): IAutoMoviePlaybackSample | null {
    const timeline: IAutoMoviePlaybackTimeline = AutoMovieEngineEditorial.sequenceTimeline(
      sequence,
      shots,
    );
    if (seconds < 0 || seconds >= timeline.runtime) return null;
    return resolveFromTimeline(sequence, timeline, seconds);
  }

  /**
   * Resolve one output instant against an already-built
   * {@link sequenceTimeline}: the random-access resolver behind
   * {@link resolveSequencePlayback}.
   *
   * The live entry is the last one whose start is at or before `seconds`, the
   * incoming shot winning inside a transition overlap and the later of two
   * equal starts winning a full-length dissolve; {@link playbackCursor} applies
   * the same rule while sweeping forward, so both return the same sample.
   * Because a cut timeline's starts never decrease and each entry ends at or
   * after the next one starts, that entry is also the last whose span contains
   * the instant.
   *
   * Precondition: `seconds` lies within `[0, runtime)` and the timeline came
   * from a sequence that passed `cutSequence`. Outside that range the answer is
   * the first entry before `0` and the last entry from `runtime` on, which is
   * not a frame anyone draws, so {@link resolveSequencePlayback} range-checks
   * first.
   *
   * @param sequence The cut the timeline was built from.
   * @param timeline The cut laid onto the output clock.
   * @param seconds Output-clock seconds.
   * @returns The live shot and its local time, with the outgoing blend or
   *   `null`.
   */
  export function resolveFromTimeline(
    sequence: IAutoMovieSequence,
    timeline: IAutoMoviePlaybackTimeline,
    seconds: number,
  ): IAutoMoviePlaybackSample {
    const entries: readonly IAutoMoviePlaybackEntry[] = timeline.entries;
    return playbackSampleAt(
      sequence,
      entries,
      playbackEntryAt(entries, seconds),
      seconds,
    );
  }
}
