import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import { signedValue } from "./signedValue";

/**
 * The image of the pieces of a route, which lie in the XZ plane of a frame and rise along its Y.
 *
 * A way that is turned over bends to the other side.
 *
 * @param signs What becomes of the numbers of a place in the axes of that frame.
 */
export function mirrorLegs(
  signs: IAutoMovieVector3,
  legs: readonly IAutoMovieMotionTrajectory.ILeg[],
): readonly IAutoMovieMotionTrajectory.ILeg[] {
  const side: number = signs.x * signs.z;
  return legs.map((leg): IAutoMovieMotionTrajectory.ILeg => {
    const rise = leg.rise === undefined ? {} : { rise: signedValue(signs.y, leg.rise) };
    switch (leg.kind) {
      case "straight":
        return { ...leg, ...rise };
      case "turn":
        return { ...leg, ...rise, angle: signedValue(side, leg.angle) };
      case "clothoid":
        return { ...leg, ...rise, curvature: signedValue(side, leg.curvature) };
    }
  });
}
