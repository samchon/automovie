import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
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
  const magnitude: number = AutoMovieGeometrySolidVector.norm(headForward);
  if (!Number.isFinite(magnitude) || magnitude === 0)
    throw new Error("eye chamber shift requires a finite non-zero headForward vector");
  const apexShift: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    skinMap(apex),
    apex,
  );
  const lensShift: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    skinMap(lens),
    lens,
  );
  const cornea: number = AutoMovieGeometrySolidVector.dot(apexShift, headForward);
  const lensPole: number = AutoMovieGeometrySolidVector.dot(lensShift, headForward);
  if (!Number.isFinite(cornea) || !Number.isFinite(lensPole))
    throw new Error("eye chamber shift requires finite landmark projections");
  return cornea <= lensPole ? apexShift : lensShift;
}
