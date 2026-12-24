import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationOperations,
} from "@automovie/geometry";

import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import type { ITrack } from "../motion-measuring/ITrack";
import type { ITrackEnd } from "../motion-measuring/ITrackEnd";
import { instantRange } from "../motion-measuring/instantRange";
import { sampleSeen } from "../motion-measuring/sampleSeen";

/**
 * The whole turn between two attitudes, in degrees from 0 to half a turn. It is read at single
 * seconds, so its answer over a time is one by samples.
 *
 * With `R` as the attitude of one seen from the other, `cos = (trace R - 1) / 2`, and the sine
 * is the length of the vector in `(R - R^T) / 2`.
 */
export function sourceAttitude(track: ITrack): IMeasureSource {
  return {
    unit: "deg",
    cuts: track.cuts,
    ...sampleSeen((second, side) => {
      const end: ITrackEnd | IMeasureOpen = track.read(second, side);
      if ("type" in end) return end;
      const { axes }: ITrackEnd = end;
      const [x, y, z]: readonly [number, number, number] = [
        axes[5]! - axes[7]!,
        axes[6]! - axes[2]!,
        axes[1]! - axes[3]!,
      ];
      return instantRange(
        AutoMovieGeometryMath.atan2(
          Math.sqrt(x * x + y * y + z * z),
          axes[0]! + axes[4]! + axes[8]! - 1,
        ) * AutoMovieGeometryRotationOperations.RAD2DEG,
      );
    }),
  };
}
