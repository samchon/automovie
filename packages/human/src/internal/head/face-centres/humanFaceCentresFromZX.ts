import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { normalizeHumanDirection } from "../../kinematics/direction/normalizeHumanDirection";
import { humanFaceCentresAlong } from "./humanFaceCentresAlong";

/**
 * Construct a right-handed orthonormal frame from an exact `z` axis and an
 * anterior `x` hint via Gram–Schmidt orthogonalization (`Y = Z x X`).
 *
 * Basis: `Derived` (exact Euclidean orthonormal frame construction).
 */
export function humanFaceCentresFromZX(
  origin: AutoMovieVector3Tuple,
  z: AutoMovieVector3Tuple,
  x: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  const Z: AutoMovieVector3Tuple = normalizeHumanDirection(z);
  const X: AutoMovieVector3Tuple = normalizeHumanDirection(
    humanFaceCentresAlong(x, Z, -AutoMovieEngineSolidVector.dot(x, Z)),
  );
  return { origin, axes: [X, AutoMovieEngineSolidVector.cross(Z, X), Z] };
}
