import type {
  IAutoMovieClip,
  IAutoMovieSampledChannel,
} from "@automovie/interface";

import type { IClipSequenceCandidate } from "./IClipSequenceCandidate";
import type { IPreparedClipSequence } from "./IPreparedClipSequence";
import type { IPreparedTracks } from "./IPreparedTracks";
import type { ISampleClipSequence } from "./ISampleClipSequence";
import { prepareClipSequence } from "./prepareClipSequence";

/**
 * Prepare each channel's latest started track, with ties by clip order.
 *
 * Select the track by the requested second before folding its clip clock.
 * Each winning record is returned at its channel's place among `keys`. A
 * sample folds each winning clip's time once and searches each sequence
 * clock once per folded time, so clips on equal key times that fold to one
 * time share the segment, as SciPy evaluates several local polynomials after
 * one interval search (e29dcb6, BSD-3-Clause,
 * `scipy/interpolate/_ppoly.pyx`, `evaluate`).
 *
 * @reference [SciPy](https://github.com/scipy/scipy): one interval search for several
 * local polynomials
 */
export function prepareSampleClipSequence(
  clips: readonly IAutoMovieClip[],
): ISampleClipSequence {
  const {
    keys,
    clips: prepared,
    clocks,
    select,
    shared,
  }: IPreparedClipSequence = prepareClipSequence(clips);
  return {
    keys,
    sample: (t: number): (IAutoMovieSampledChannel | undefined)[] => {
      const times: number[] = [];
      // By sequence clock, the folded time last searched and its segment.
      const searched: number[] = [];
      const segments: number[] = [];
      const ordinals: number[] | undefined = shared ? [] : undefined;
      return select.map(
        (
          choose: IPreparedClipSequence["select"][number],
        ): IAutoMovieSampledChannel | undefined => {
          const winner: IClipSequenceCandidate | undefined = choose(t, ordinals);
          if (winner === undefined) return undefined;
          const clip: IPreparedTracks = prepared[winner.clip]!;
          const time: number = (times[winner.clip] ??= clip.normalize(t));
          const { channel, clock, read } = winner.track;
          if (clock < 0)
            return { channel: { ...channel }, value: read(time, 0) };
          const place: number = clocks[winner.clip]![clock]!;
          if (searched[place] !== time) {
            searched[place] = time;
            segments[place] = clip.clocks[clock]!(time);
          }
          return {
            channel: { ...channel },
            value: read(time, segments[place]!),
          };
        },
      );
    },
  };
}
