import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Compute the conservative posterior-bound rigid orbital translation of the
 * eye segment frame under cranial wall tissue scaling.
 *
 * Anatomical and mathematical basis (`Derived` + provisional `ESTIMATE`):
 * - Evaluates the cranial-wall tissue displacement at both anterior chamber
 *   landmarks (`apex` at corneal apex and `lens` at anterior lens pole) and
 *   selects whichever displacement has the smaller projection along the head's
 *   forward axis `+X`:
 *   - Under head depth expansion, this anchors to the deeper `lens` shift;
 *   - Under head depth contraction, it retracts with the `apex` shift,
 *     preventing corneal protrusion through the eyelid in either direction.
 * - Provisional limitation: pure rigid translation driven by trunk-axis
 *   head-skin radial scaling does not yet couple to interpupillary distance
 *   (IPD), bony orbital rim landmarks, or exophthalmometry.
 */
export function computeHumanEyeChamberShift(
  apex: AutoMovieVector3Tuple,
  lens: AutoMovieVector3Tuple,
  skinMap: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple,
  headForward: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  if (AutoMovieEngineSolidVector.norm(headForward) === 0)
    throw new Error("eye chamber shift requires non-zero headForward vector");
  const apexShift: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    skinMap(apex),
    apex,
  );
  const lensShift: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    skinMap(lens),
    lens,
  );
  return AutoMovieEngineSolidVector.dot(apexShift, headForward) <=
    AutoMovieEngineSolidVector.dot(lensShift, headForward)
    ? apexShift
    : lensShift;
}
