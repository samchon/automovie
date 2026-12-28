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
  const clipCount: number = prepared.length;
  let clockCount: number = 0;
  for (let i: number = 0; i < clocks.length; ++i) {
    const row = clocks[i]!;
    for (let j: number = 0; j < row.length; ++j) {
      const place: number = row[j]!;
      if (place + 1 > clockCount) clockCount = place + 1;
    }
  }
  const selectCount: number = select.length;
  const scratchTimes: Float64Array = new Float64Array(clipCount);
  const scratchTimeStamp: Int32Array = new Int32Array(clipCount);
  const scratchSearched: Float64Array = new Float64Array(clockCount);
  const scratchSearchedStamp: Int32Array = new Int32Array(clockCount);
  const scratchSegments: Int32Array = new Int32Array(clockCount);
  const scratchOrdinals: number[] | undefined = shared ? [] : undefined;
  let stamp: number = 0;
  let inUse: boolean = false;

  return {
    keys,
    sample: (t: number): (IAutoMovieSampledChannel | undefined)[] => {
      const reused: boolean = !inUse;
      let times: Float64Array;
      let timeStamp: Int32Array;
      let searched: Float64Array;
      let searchedStamp: Int32Array;
      let segments: Int32Array;
      let ordinals: number[] | undefined;
      let currentStamp: number;
      if (reused) {
        inUse = true;
        if (stamp === 0x7fffffff) {
          scratchTimeStamp.fill(0);
          scratchSearchedStamp.fill(0);
          stamp = 0;
        }
        currentStamp = ++stamp;
        times = scratchTimes;
        timeStamp = scratchTimeStamp;
        searched = scratchSearched;
        searchedStamp = scratchSearchedStamp;
        segments = scratchSegments;
        ordinals = scratchOrdinals;
        if (ordinals !== undefined) ordinals.length = 0;
      } else {
        currentStamp = 1;
        times = new Float64Array(clipCount);
        timeStamp = new Int32Array(clipCount);
        searched = new Float64Array(clockCount);
        searchedStamp = new Int32Array(clockCount);
        segments = new Int32Array(clockCount);
        ordinals = shared ? [] : undefined;
      }
      try {
        const out: (IAutoMovieSampledChannel | undefined)[] = new Array(
          selectCount,
        );
        for (let i: number = 0; i < selectCount; ++i) {
          const winner: IClipSequenceCandidate | undefined = select[i]!(
            t,
            ordinals,
          );
          if (winner === undefined) {
            out[i] = undefined;
            continue;
          }
          const clipIndex: number = winner.clip;
          const clip: IPreparedTracks = prepared[clipIndex]!;
          let time: number;
          if (timeStamp[clipIndex] === currentStamp) {
            time = times[clipIndex]!;
          } else {
            time = clip.normalize(t);
            times[clipIndex] = time;
            timeStamp[clipIndex] = currentStamp;
          }
          const { channel, clock, read } = winner.track;
          if (clock < 0) {
            out[i] = { channel: { ...channel }, value: read(time, 0) };
            continue;
          }
          const place: number = clocks[clipIndex]![clock]!;
          if (
            searchedStamp[place] !== currentStamp ||
            searched[place] !== time
          ) {
            searchedStamp[place] = currentStamp;
            searched[place] = time;
            segments[place] = clip.clocks[clock]!(time);
          }
          out[i] = {
            channel: { ...channel },
            value: read(time, segments[place]!),
          };
        }
        return out;
      } finally {
        if (reused) {
          if (scratchOrdinals !== undefined) scratchOrdinals.length = 0;
          inUse = false;
        }
      }
    },
  };
}
