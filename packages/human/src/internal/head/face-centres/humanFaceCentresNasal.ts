import { AutoMovieCoreSolidVector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { normalizeHumanDirection } from "../../kinematics/direction/normalizeHumanDirection";

/**
 * Signed dividing surface for the nasal region: the coronal-tilted plane
 * through both alar bases parallel to the subnasale-to-nasion axis, bounded
 * vertically between the levels of subnasale and nasion.
 *
 * Basis: `Derived` exact half-space intersection (negative anterior to the
 * alar-base plane and between subnasale and nasion).
 */
export function humanFaceCentresNasal(
  nasion: AutoMovieVector3Tuple,
  subnasale: AutoMovieVector3Tuple,
  alarBase: AutoMovieVector3Tuple,
): (point: AutoMovieVector3Tuple) => number {
  const span: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
    nasion,
    subnasale,
  );
  const axis: AutoMovieVector3Tuple = normalizeHumanDirection(span);
  const length: number = AutoMovieCoreSolidVector.dot(span, axis);
  const raw: AutoMovieVector3Tuple = normalizeHumanDirection(
    AutoMovieCoreSolidVector.cross(axis, [0, 0, 1]),
  );
  // Orient the normal anteriorly toward subnasale, which stands ahead of the alar bases.
  const front: AutoMovieVector3Tuple =
    AutoMovieCoreSolidVector.dot(
      AutoMovieCoreSolidVector.sub(subnasale, alarBase),
      raw,
    ) > 0
      ? raw
      : [-raw[0], -raw[1], -raw[2]];
  return (point: AutoMovieVector3Tuple): number => {
    const t: number = AutoMovieCoreSolidVector.dot(
      AutoMovieCoreSolidVector.sub(point, subnasale),
      axis,
    );
    return Math.max(
      -AutoMovieCoreSolidVector.dot(
        AutoMovieCoreSolidVector.sub(point, alarBase),
        front,
      ),
      t - length,
      -t,
    );
  };
}
