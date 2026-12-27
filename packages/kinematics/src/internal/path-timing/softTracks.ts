import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPlainRange } from "./IPlainRange";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { firstSlope } from "./firstSlope";
import { slopeRange } from "./slopeRange";
import { trackPiece } from "./trackPiece";

/**
 * The limits for a course whose acceleration may step, before it is averaged.
 *
 * Under a limit of the change of acceleration, an acceleration above the root of that
 * limit times the greatest speed is over before it is reached. So is one above the cube
 * root of its square times the way. These two bound the acceleration of a curve that has
 * no such limit of its own.
 *
 * @param share Share of each acceleration that is allowed. The speed gets the root of it,
 *   and never less than what is there at an end.
 */
export function softTracks(
  tracks: readonly ITimingTrack[],
  { from, to, start, end }: ITimingStretch,
  share: number,
): readonly ITimingTrack[] {
  return tracks.map((track: ITimingTrack): ITimingTrack => {
    const { least, greatest }: IPlainRange = slopeRange(track, from, to);
    const slope: number = Math.max(-least, greatest);
    if (slope === 0) return track;
    const { speed, gain, braking, jerk, knots }: ITimingTrack = track;
    const most: number = jerk === Infinity
      ? Infinity
      : Math.min(Math.sqrt(speed * jerk), AutoMovieGeometryMath.pow(jerk * jerk * slope * (to - from), 1 / 3));
    const kept: number = Math.max(
      ...([[from, start], [to, end]] as const).map(([place, rate]): number =>
        rate * Math.abs(firstSlope(track, trackPiece(knots, place), place))),
    );
    return {
      ...track,
      speed: Math.min(speed, Math.max(kept, (speed * Math.sqrt(share)) / (1 + ROOM))),
      gain: (Math.min(gain, most) * share) / (1 + ROOM),
      braking: (Math.min(braking, most) * share) / (1 + ROOM),
    };
  });
}

/**
 * Share by which the limits are taken lower, because the test of a course bounds the share
 * that it reaches from above and a little too high.
 */
const ROOM = 2e-4;
