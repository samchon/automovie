import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IKnot } from "./IKnot";

const ZERO = AutoMovieGeometryKinematicsOperations.ZERO;

/** Express the joint's world gravity once in each knot's centre space. */
export function prepareGravity(
  knots: readonly IKnot[],
  gravity: number,
): (knot: number) => IAutoMovieVector3 {
  if (gravity === 0) return (): IAutoMovieVector3 => ZERO;
  const down: IAutoMovieVector3 = { x: 0, y: -gravity, z: 0 };
  const pulls: IAutoMovieVector3[] = knots.map(
    ({ centre }: IKnot): IAutoMovieVector3 =>
      AutoMovieGeometryQuaternion.rotateVector(centre.inverse, down),
  );
  return (knot: number): IAutoMovieVector3 => pulls[knot]!;
}
