import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanLidPoint } from "./IHumanLidPoint";

/**
 * Share of the common pitch of both lids along the aperture, between its two canthi.
 *
 * The edge of a lid is a band held at both canthi. Seen from the front it is a parabola,
 * and it stays one as the lid moves. So each half of the way falls with the square of the
 * distance from the gaze axis to nothing at its canthus.
 *
 * On the unit sphere a pitch that depends on the lateral coordinate alone keeps that
 * coordinate and the separation of the two lids there. The caller applies it directly to
 * elevation before sampling the turned globe.
 *
 * @reference Malbouisson, Baccega and Cruz 2000, "The geometrical basis of the eyelid
 *   contour", Ophthalmic Plastic and Reconstructive Surgery 16(6), 427-431: the parabola
 *   of the upper lid. ESTIMATE: the lower one is taken alike.
 *
 * @param first End of the aperture towards negative Z.
 * @param last End of the aperture towards positive Z.
 * @returns Share of common pitch at the lateral component of a unit ray.
 */
export function prepareHumanLidTurn(
  first: IHumanLidPoint,
  last: IHumanLidPoint,
): (z: number) => number {
  const [negative, positive]: number[] = [first, last].map(
    ({ rest }: IHumanLidPoint): number => rest[2] / AutoMovieGeometryMath.hypot(...rest),
  );
  return (z: number): number => Math.max(
    0,
    1 - AutoMovieGeometryMath.pow(z / (z < 0 ? negative! : positive!), 2),
  );
}
