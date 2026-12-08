import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { normalizeHumanDirection } from "../../kinematics/direction/normalizeHumanDirection";

/**
 * The nose's dividing surface: the plane through both alar bases (the +Z one given, its twin its reflection in `z = 0`) parallel to the
 * line from subnasale to nasion, between the levels of subnasale and nasion along that line. The measure is the greatest of the
 * distance behind the plane and the distance past either level: negative inside, where the skin is the nose's. Two planes through
 * nasion and subnasale, one through each alar base, were read on a reference first and kept the cheek and the lower lid in front of
 * them, 578 vertices of the eye's own.
 */
export function humanF1FaceCentresNasal(nasion: AutoMovieVector3Tuple, subnasale: AutoMovieVector3Tuple, alarBase: AutoMovieVector3Tuple): (p: AutoMovieVector3Tuple) => number {
  const axis: AutoMovieVector3Tuple = normalizeHumanDirection(
    AutoMovieEngineSolidVector.sub(nasion, subnasale),
  );
  const length: number = AutoMovieEngineSolidVector.dot(
    AutoMovieEngineSolidVector.sub(nasion, subnasale),
    axis,
  );
  const raw: AutoMovieVector3Tuple = normalizeHumanDirection(
    AutoMovieEngineSolidVector.cross(axis, [0, 0, 1]),
  );

  // The plane's normal faces subnasale, which stands ahead of the alar bases.
  const front: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(subnasale, alarBase), raw) > 0
    ? raw
    : [-raw[0], -raw[1], -raw[2]];
  return (p: AutoMovieVector3Tuple): number => {
    const t: number = AutoMovieEngineSolidVector.dot(
      AutoMovieEngineSolidVector.sub(p, subnasale),
      axis,
    );
    return Math.max(
      -AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(p, alarBase), front),
      t - length,
      -t,
    );
  };
}
