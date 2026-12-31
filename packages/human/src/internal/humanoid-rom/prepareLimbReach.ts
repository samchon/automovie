import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";

import type { IHumanSwingTwistLimit } from "./IHumanSwingTwistLimit";
import type { ILimbReach } from "./ILimbReach";
import { limbFrame } from "./limbFrame";

/**
 * Read the measured border of a limb. It runs straight between two of its values and nowhere
 * beyond the stated reach.
 */
export function prepareLimbReach(
  { axes, border, reach = 180 }: Pick<IHumanSwingTwistLimit, "reach"> &
    Required<Pick<IHumanSwingTwistLimit, "axes" | "border">>,
): ILimbReach {
  const { along, from, across } = limbFrame(axes);
  const ends: readonly number[] = border.map((end) => Math.min(reach, end));
  const most = (azimuth: number): number => {
    const place: number = AutoMovieGeometryMath.positiveModulo(azimuth, 360) / (360 / ends.length);
    const before: number = Math.floor(place) % ends.length;
    const after: number = (before + 1) % ends.length;
    return ends[before]! +
      (ends[after]! -
      ends[before]!) * (place -
      Math.floor(place));
  };
  return {
    along,
    from,
    across,
    most,
    past: (direction) => {
      const [first, second] = [AutoMovieGeometryVector3.dot(direction, from), AutoMovieGeometryVector3.dot(direction, across)];
      return AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(AutoMovieGeometryMath.hypot(first, second), AutoMovieGeometryVector3.dot(direction, along))) -
        most(AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(second, first)));
    },
  };
}
