import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import { channelKey } from "../../scene-graph/resolve/channelKey";
import { prepareNormalizeClipTime } from "../normalizeClipTime";
import type { IPreparedTrack } from "./IPreparedTrack";
import type { IPreparedTrackClock } from "./IPreparedTrackClock";
import type { IPreparedTracks } from "./IPreparedTracks";
import { prepareTrack } from "./prepareTrack";
import { prepareTrackClock } from "./prepareTrackClock";
import { sameTrackTimes } from "./sameTrackTimes";
import { validateClipDuration } from "./validateClipDuration";
import { validateTrackShape } from "./validateTrackShape";

/**
 * Validate a clip once and prepare each of its tracks.
 *
 * Tracks on equal key times share one clock, wherever they stand in the clip,
 * so a sample searches each distinct time array once and passes the segment
 * to every track on it. ozz-animation (744eb9d) likewise keeps one
 * `timepoints` array that every track's keys index
 * (`src/animation/runtime/sampling_job.cc`, `KeyRatio`).
 */
export function prepareTracks(clip: IAutoMovieClip): IPreparedTracks {
  validateClipDuration(clip.duration);
  const keys: string[] = [];
  const seen: Set<string> = new Set();
  const clocks: IPreparedTrackClock[] = [];
  const tracks: IPreparedTrack[] = clip.tracks.map(
    (track: IAutoMovieTrack): IPreparedTrack => {
      const key: string = channelKey(track.channel);
      if (seen.has(key)) throw new Error(`duplicate track channel "${key}"`);
      seen.add(key);
      keys.push(key);
      const start: number = track.times[0]!;
      validateTrackShape(track, key, clip.duration);
      const clock: number = clockOf(track.times);
      return {
        channel: { ...track.channel },
        start,
        clock,
        read: prepareTrack(track, clocks[clock]),
      };
    },
  );
  return {
    keys,
    tracks,
    clocks: clocks.map(
      (clock: IPreparedTrackClock): ((time: number) => number) =>
        clock.segmentAt,
    ),
    times: clocks.map(
      (clock: IPreparedTrackClock): readonly number[] => clock.times,
    ),
    normalize: prepareNormalizeClipTime(clip.duration, clip.loop),
  };

  // One or two keys need no segment search.
  function clockOf(times: readonly number[]): number {
    if (times.length < 3) return -1;
    const found: number = clocks.findIndex(
      (clock: IPreparedTrackClock): boolean =>
        sameTrackTimes(clock.times, times),
    );
    return found !== -1 ? found : clocks.push(prepareTrackClock(times)) - 1;
  }
}
