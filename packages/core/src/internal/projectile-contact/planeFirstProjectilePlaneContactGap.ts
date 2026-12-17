import type {
  IAutoMovieProjectileFirstContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IFirstProjectilePlaneContactPlaneGap } from "./IFirstProjectilePlaneContactPlaneGap";
import type { IFirstProjectilePlaneContactPlaneTrajectory } from "./IFirstProjectilePlaneContactPlaneTrajectory";
import type { IFirstProjectilePlaneContactPlaneVector } from "./IFirstProjectilePlaneContactPlaneVector";
import { planeFirstProjectilePlaneContactVector } from "./planeFirstProjectilePlaneContactVector";

/** Project the leg and plane point onto the bound normal once. */
export function planeFirstProjectilePlaneContactGap(
  flight: IFirstProjectilePlaneContactPlaneTrajectory,
  plane: IAutoMovieProjectileFirstContact.IPlane,
  radius: IMotionKeyFraction,
): IFirstProjectilePlaneContactPlaneGap {
  const { x, y, z }: IFirstProjectilePlaneContactPlaneVector = planeFirstProjectilePlaneContactVector(
    plane.normal,
  );
  function project(
    v: IFirstProjectilePlaneContactPlaneVector,
  ): IMotionKeyFraction {
    return addMotionKeyFractions(
      addMotionKeyFractions(
        multiplyMotionKeyFractions(x, v.x),
        multiplyMotionKeyFractions(y, v.y),
      ),
      multiplyMotionKeyFractions(z, v.z),
    );
  }
  // Jolt 7f019b73, CastSphereVsTriangles.cpp, tests signed height against
  // radius and intersects the linear cast. Gravity adds the quadratic term.
  const surface: IMotionKeyFraction = project(
    planeFirstProjectilePlaneContactVector(plane.point),
  );
  return {
    quadratic: scaleMotionKeyFraction(project(flight.gravity), 1n, 2n),
    linear: project(flight.velocity),
    constant: subtractMotionKeyFractions(
      subtractMotionKeyFractions(project(flight.origin), surface),
      radius,
    ),
    height: (point: Readonly<IAutoMovieVector3>): IMotionKeyFraction =>
      subtractMotionKeyFractions(
        project(planeFirstProjectilePlaneContactVector(point)),
        surface,
      ),
  };
}
