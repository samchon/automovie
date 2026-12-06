import type { IAutoMovieClip, IAutoMovieSampledChannel } from "@automovie/interface";

import type { ISampleClipSequence } from "./ISampleClipSequence";
import type { IPreparedTrack } from "./IPreparedTrack";
import type { IPreparedTracks } from "./IPreparedTracks";
import { prepareClipSequenceSelections } from "./prepareClipSequenceSelections";
import { prepareTracks } from "./prepareTracks";
import { sampleTrack } from "./sampleTrack";

/**
 * Prepare each channel's latest started track, with ties by clip order.
 *
 * Select the track by the requested second before folding its clip clock.
 * Each winning record is returned at its channel's place among `keys`.
 */
export function prepareSampleClipSequence(
  clips: readonly IAutoMovieClip[],
): ISampleClipSequence {
  if (clips.length === 1) {
    const clip: IPreparedTracks = prepareTracks(clips[0]!);
    return {
      keys: clip.keys,
      sample: (t: number): (IAutoMovieSampledChannel | undefined)[] => {
        let time: number | undefined;
        let segments: number[] | undefined;
        return clip.tracks.map(
          (track: IPreparedTrack): IAutoMovieSampledChannel | undefined => {
            if (track.start <= t) {
              const at: number = (time ??= clip.normalize(t));
              segments ??= clip.clocks.map(
                (segmentAt: (time: number) => number): number => segmentAt(at),
              );
              return sampleTrack(track, at, segments);
            }
            return undefined;
          },
        );
      },
    };
  }
  const prepared: IPreparedTracks[] = clips.map(prepareTracks);
  const keys: string[] = [];
  const places: Map<string, number> = new Map();
  const candidates: ISampleClipSequenceCandidate[][] = [];
  prepared.forEach((clip: IPreparedTracks, clipPlace: number): void => {
    clip.tracks.forEach((track: IPreparedTrack, trackPlace: number): void => {
      const key: string = clip.keys[trackPlace]!;
      let place: number | undefined = places.get(key);
      if (place === undefined) {
        place = keys.push(key) - 1;
        places.set(key, place);
        candidates.push([]);
      }
      candidates[place]!.push({
        clip: clipPlace,
        track,
      });
    });
  });
  const { select, shared } = prepareClipSequenceSelections(candidates);
  return {
    keys,
    sample: (t: number): (IAutoMovieSampledChannel | undefined)[] => {
      const normalized: number[] = [];
      const segmentsByClip: number[][] = [];
      const ordinals: number[] | undefined = shared ? [] : undefined;
      return select.map((choose) => {
        const winner: ISampleClipSequenceCandidate | undefined = choose(
          t,
          ordinals,
        );
        if (winner === undefined) return undefined;
        const source: IPreparedTracks = prepared[winner.clip]!;
        let time: number | undefined = normalized[winner.clip];
        if (time === undefined) {
          const at: number = source.normalize(t);
          time = at;
          normalized[winner.clip] = at;
          segmentsByClip[winner.clip] = source.clocks.map(
            (segmentAt: (time: number) => number): number => segmentAt(at),
          );
        }
        return sampleTrack(winner.track, time, segmentsByClip[winner.clip]!);
      });
    },
  };
}

interface ISampleClipSequenceCandidate {
  clip: number;
  track: IPreparedTrack;
}
