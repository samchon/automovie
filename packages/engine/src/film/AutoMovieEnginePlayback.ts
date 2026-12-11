import {
  IAutoMovieSequenceEntry,
  IAutoMovieShot,
  type IAutoMovieClassifyPlaybackBoundary,
  type IAutoMoviePlaybackEntry,
  type IAutoMoviePlaybackLayer,
  type IAutoMoviePlaybackSample,
  type IAutoMoviePlaybackTimeline,
  type IAutoMoviePreparePlaybackTimeline,
  type IAutoMovieSequence,
} from "@automovie/interface";

import type { IAuthoredShot } from "../internal/film-shared/IAuthoredShot";
import { playbackSampleAt } from "../internal/film-shared/playbackSampleAt";
import { refusePlaybackBoundary } from "../internal/shot-playback/refusePlaybackBoundary";
import { resumesShot } from "../internal/shot-playback/resumesShot";
import { AutoMovieEngineEditorial } from "./AutoMovieEngineEditorial";

/** Prepare a playback timeline and read its entries, layers and boundaries. */
export namespace AutoMovieEnginePlayback {
  /**
   * Classify continuity between two output instants.
   *
   * An entry starts with its incoming instant. A single entry or an exactly contiguous same-shot hard cut is continuous unless a declared source break lies in `(before, after]`. Any transition overlap or other entry change is a cut.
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
      return refusePlaybackBoundary(props);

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
      return { success: true, value: { boundary: "cut", ...ends } };

    const broken: boolean = (props.discontinuities ?? []).some(
      ({ shot, seconds }): boolean =>
        shot === first.shot && first.time < seconds && seconds <= second.time,
    );
    return {
      success: true,
      value: { boundary: broken ? "discontinuity" : "continuous", ...ends },
    };
  }

  /**
   * Prepare a stateful playback sweep for nondecreasing output seconds.
   *
   * Use the matching timeline of an admitted cut. Equal starts select the latest entry. Use {@link resolveFromTimeline} for random access.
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
   * Select the latest entry starting at or before an output instant.
   *
   * With `includeStart` false, select strictly earlier starts. Use a nonempty timeline with nondecreasing starts. Queries before the first start select the first entry.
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
   * Map output seconds to an entry's shot clock.
   *
   * The affine map uses the entry's offset and a playback rate of `1` when omitted. It also extrapolates outside the entry's span.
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
   * Sample the cut once per output frame.
   *
   * Frames are `i / fps` for `round(runtime * fps)` indices. A nonpositive fps or invalid timeline throws. Storage is proportional to frame count.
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
   * Resolve compositing layers at one output instant.
   *
   * Use the matching timeline of an admitted cut. A dissolve returns outgoing then incoming layers with complementary weights. A fade selects the outgoing layer before the midpoint and the incoming layer from weight zero at the midpoint.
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
   * Select the layer with the greatest compositing weight.
   *
   * A tie selects the incoming layer. An empty list throws.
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
   * Prepare an admitted cut's layout and shared shot index.
   *
   * Empty cuts, duplicate or missing shots, a first-entry transition, and unrepresentable output intervals throw. Extra supplied shots are indexed without adding entries.
   *
   * @returns The output-clock timeline and its unambiguous supplied-shot index.
   */
  export function preparePlaybackTimeline(
    sequence: IAutoMovieSequence,
    shots: readonly IAutoMovieShot[],
  ): IAutoMoviePreparePlaybackTimeline.IResult {
    if (sequence.shots.length === 0)
      throw new Error(`sequence "${sequence.id}" must contain at least one shot`);
    const shotById: Map<string, IAuthoredShot> =
      new Map();
    shots.forEach((shot: IAutoMovieShot, index: number): void => {
      const existing: IAuthoredShot | undefined = shotById.get(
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
        const found: IAuthoredShot | undefined = shotById.get(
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
   * Resolve one output instant and rebuild its timeline.
   *
   * Returns `null` outside `[0, runtime)`. Invalid sequences throw as in {@link sequenceTimeline}. Reuse a prepared timeline for multiple queries.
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
   * Resolve an in-range output instant against an admitted timeline.
   *
   * Select the latest entry starting at or before the instant, including ties and transition overlaps. Use {@link resolveSequencePlayback} when the query needs range checking.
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
