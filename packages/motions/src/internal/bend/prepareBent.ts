import {
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IArm } from "./IArm";
import { square } from "./square";

/**
 * The elbow of an arm whose wrist reaches a point, on its two-bone circle
 * nearest a pole: the law of cosines lifts the upper arm off the
 * shoulder-to-wrist line, toward the pole's side of it.
 */
export function prepareBent(
  arm: IArm,
): (
  wrist: IAutoMovieVector3,
  toward: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const solve: ReturnType<
    typeof AutoMovieEngineKinematics.prepareSolveTwoBoneIK
  > = AutoMovieEngineKinematics.prepareSolveTwoBoneIK(arm.upper, arm.lower);
  return (
    wrist: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      wrist,
      arm.shoulder,
    );
    const distance: number = AutoMovieEngineVector3.length(reach);
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      reach,
      1 / distance,
    );
    const lift: number = (solve(distance).lift * Math.PI) / 180;
    const side: IAutoMovieVector3 = square(
      AutoMovieEngineVector3.subtract(toward, arm.shoulder),
      line,
    );
    return AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.addScaled(
        arm.shoulder,
        line,
        arm.upper * Math.cos(lift),
      ),
      side,
      arm.upper * Math.sin(lift),
    );
  };
}
