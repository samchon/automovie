import type {
  IAutoMovieClip,
  IAutoMovieSampledChannel,
} from "@automovie/interface";

import type { IPreparedTracks } from "./IPreparedTracks";
import type { ISampleClip } from "./ISampleClip";
import { prepareTracks } from "./prepareTracks";
import { sampleTrack } from "./sampleTrack";

/**
 * Prepare every admitted track on the native playback clock.
 *
 * Repeat seams select the opening state. STEP changes at exact keys. LINEAR
 * uses quaternion slerp where declared. Cubic Hermite scales tangents by segment
 * duration and normalizes interpolated rotations. Before/after-key endpoints
 * copy authored values verbatim.
 *
 * Negative times clamp to zero or wrap for a looping clip. A zero duration
 * reads at zero. Finite linear endpoints remain sampleable when their
 * difference overflows. Malformed durations or tracks and duplicate channel
 * keys throw at preparation.
 *
 * Each sample searches each distinct key-time array once.
 */
export function prepareSampleClip(
  clip: IAutoMovieClip,
  path?: string,
): ISampleClip {
  const prepared: IPreparedTracks = prepareTracks(clip, path);
  const clockList = prepared.clocks;
  const trackList = prepared.tracks;
  const clockCount: number = clockList.length;
  const trackCount: number = trackList.length;
  const scratchSegments: Int32Array = new Int32Array(clockCount);
  let inUse: boolean = false;
  return {
    keys: prepared.keys,
    sample: (t: number): IAutoMovieSampledChannel[] => {
      const reused: boolean = !inUse;
      const segments: Int32Array = reused
        ? scratchSegments
        : new Int32Array(clockCount);
      if (reused) inUse = true;
      try {
        const time: number = prepared.normalize(t);
        for (let i: number = 0; i < clockCount; ++i)
          segments[i] = clockList[i]!(time);
        const out: IAutoMovieSampledChannel[] = new Array(trackCount);
        for (let i: number = 0; i < trackCount; ++i)
          out[i] = sampleTrack(trackList[i]!, time, segments);
        return out;
      } finally {
        if (reused) inUse = false;
      }
    },
  };
}
