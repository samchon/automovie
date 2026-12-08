import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { normalizeHumanDirection } from "../../kinematics/direction/normalizeHumanDirection";
import { humanF1FaceCentresAlong } from "./humanF1FaceCentresAlong";

/**
 * A frame from an exact Z and a hint for X: X is the hint made square to Z, Y = Z x X.
 */
export function humanF1FaceCentresFromZX(origin: AutoMovieVector3Tuple, z: AutoMovieVector3Tuple, x: AutoMovieVector3Tuple): IAutoMovieHumanSegmentFrame {
  const Z: AutoMovieVector3Tuple = normalizeHumanDirection(z);
  const X: AutoMovieVector3Tuple = normalizeHumanDirection(
    humanF1FaceCentresAlong(x, Z, -AutoMovieEngineSolidVector.dot(x, Z)),
  );
  return { origin, axes: [X, AutoMovieEngineSolidVector.cross(Z, X), Z] };
}
