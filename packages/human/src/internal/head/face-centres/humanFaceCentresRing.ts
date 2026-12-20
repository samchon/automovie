import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { normalizeHumanDirection } from "../../kinematics/direction/normalizeHumanDirection";
import type { IHumanFacePlane } from "./IHumanFacePlane";
import { humanFaceCentresAlong } from "./humanFaceCentresAlong";

/**
 * Construct the cervical dividing plane orthogonal to the neck-to-head axis
 * (`headOrigin - neckBase`) passing through the soft-tissue cervical point.
 *
 * Basis: `Derived` (exact plane projection onto the neck–head axis; landmark
 * definition follows Legan & Burstone's cervical point C).
 */
export function humanFaceCentresRing(
  neckBase: AutoMovieVector3Tuple,
  headOrigin: AutoMovieVector3Tuple,
  cervical: AutoMovieVector3Tuple,
): IHumanFacePlane {
  const normal: AutoMovieVector3Tuple = normalizeHumanDirection(
    AutoMovieGeometrySolidVector.sub(headOrigin, neckBase),
  );
  const station: number = AutoMovieGeometrySolidVector.dot(
    AutoMovieGeometrySolidVector.sub(cervical, headOrigin),
    normal,
  );
  return {
    point: humanFaceCentresAlong(headOrigin, normal, station),
    normal,
    station,
  };
}
