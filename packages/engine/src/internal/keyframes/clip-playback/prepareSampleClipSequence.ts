import { IAutoMovieClip, type IAutoMovieSampledChannel } from "@automovie/interface";
import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";
import type { AutoMovieEngineSequence } from "../../../resolve/AutoMovieEngineSequence";
import type { IPreparedTrack } from "./IPreparedTrack";
import type { IPreparedTracks } from "./IPreparedTracks";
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
): AutoMovieEngineSequence.ISampleClipSequence {
  if (clips.length === 1) {
    const clip: IPreparedTracks = prepareTracks(clips[0]!);
    return {
      keys: clip.keys,
      sample: (t: number): (IAutoMovieSampledChannel | undefined)[] => {
        let time: number | undefined;
        return clip.tracks.map(
          (track: IPreparedTrack): IAutoMovieSampledChannel | undefined => {
            if (track.start <= t) {
              time ??= clip.normalize(t);
              return sampleTrack(track, time);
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
  const selections: ((
    t: number,
  ) => ISampleClipSequenceCandidate | undefined)[] = candidates.map(
    (ordered: ISampleClipSequenceCandidate[]) => {
      ordered.sort(
        (
          left: ISampleClipSequenceCandidate,
          right: ISampleClipSequenceCandidate,
        ): number =>
          left.track.start - right.track.start || left.clip - right.clip,
      );
      const next: (t: number) => number =
        AutoMovieEngineKeyframeSearch.prepareFirstAfter(
          ordered.length,
          (index: number): number => ordered[index]!.track.start,
        );
      return (t: number): ISampleClipSequenceCandidate | undefined =>
        ordered[next(t) - 1];
    },
  );
  return {
    keys,
    sample: (t: number): (IAutoMovieSampledChannel | undefined)[] => {
      const normalized: number[] = [];
      return selections.map((select) => {
        const winner: ISampleClipSequenceCandidate | undefined = select(t);
        if (winner === undefined) return undefined;
        const source: IPreparedTracks = prepared[winner.clip]!;
        let time: number | undefined = normalized[winner.clip];
        if (time === undefined) {
          time = source.normalize(t);
          normalized[winner.clip] = time;
        }
        return sampleTrack(winner.track, time);
      });
    },
  };
}

interface ISampleClipSequenceCandidate {
  clip: number;
  track: IPreparedTrack;
}
