/**
 * Round the last part of a chain's reach with ozz-animation's SoftenTarget.
 * ozz-animation 744eb9d, src/animation/runtime/ik_two_bone_job.cc, MIT.
 * The caller admits distance above onset and positive remaining reach.
 */
export function softenTwoBoneDistance(
  distance: number,
  onset: number,
  remainder: number,
): number {
  const shifted: number = (distance - onset) / remainder + 3;
  const left: number = 81 / (shifted * shifted * shifted * shifted);
  return onset + remainder - remainder * left;
}
