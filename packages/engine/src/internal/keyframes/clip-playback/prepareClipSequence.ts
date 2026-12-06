import type { IAutoMovieClip } from "@automovie/interface";

import type { IClipSequenceCandidate } from "./IClipSequenceCandidate";
import type { IPreparedClipSequence } from "./IPreparedClipSequence";
import type { IPreparedTrack } from "./IPreparedTrack";
import type { IPreparedTracks } from "./IPreparedTracks";
import { prepareClipSequenceSelections } from "./prepareClipSequenceSelections";
import { prepareTracks } from "./prepareTracks";

/**
 * Admit every clip of a sequence and bind each channel's choice of its latest
 * started track, ties by clip order.
 *
 * Every track of every clip is validated here, whichever channels a reader
 * later requests, so the first refusal does not depend on the reader.
 */
export function prepareClipSequence(
  clips: readonly IAutoMovieClip[],
): IPreparedClipSequence {
  const prepared: IPreparedTracks[] = clips.map(prepareTracks);
  const keys: string[] = [];
  const places: Map<string, number> = new Map();
  const candidates: IClipSequenceCandidate[][] = [];
  prepared.forEach((clip: IPreparedTracks, clipPlace: number): void => {
    clip.tracks.forEach((track: IPreparedTrack, trackPlace: number): void => {
      const key: string = clip.keys[trackPlace]!;
      let place: number | undefined = places.get(key);
      if (place === undefined) {
        place = keys.push(key) - 1;
        places.set(key, place);
        candidates.push([]);
      }
      candidates[place]!.push({ clip: clipPlace, track });
    });
  });
  const { select, shared } = prepareClipSequenceSelections(candidates);
  return { keys, clips: prepared, select, shared };
}
