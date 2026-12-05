import type { IAutoMovieMotionHumanBlast } from "@automovie/interface";

/**
 * A blast's impulse at a distance from its centre: a point and an instant from
 * which an impulse reaches every person whose colliders lie within a radius,
 * falling with distance (a grenade's burst, a shell's, a charge's).
 *
 * Each person reached receives one hit (`AutoMovieMotionHumanPerformance.hits`),
 * source `impactOutput`, whose impulse points from the blast's point to the
 * nearest point of their colliders. The impulse's magnitude is `impulse` at
 * the reference distance of one metre and falls as the inverse square of the
 * distance beyond it, the spreading of a spherical front's energy; no
 * blast-loading source has been read for it (Kingery and Bulmash's scaled
 * impulse curves are the reference to read), so the falloff is provisional and
 * only its monotone fall is relied on.
 * Parameter blast: The blast.
 * Parameter distance: Metres from its centre.
 * Returns: Newton seconds.
 */
export function readHumanBlastImpulse(
  blast: IAutoMovieMotionHumanBlast.IBlast,
  distance: number,
): number {
  const d: number = Math.max(REFERENCE, distance);
  return blast.impulse * (REFERENCE / d) ** 2;
}

/**
 * The reference distance the impulse is stated at, metres.
 */
const REFERENCE: number = 1;
