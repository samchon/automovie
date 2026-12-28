import type { IMassLoad } from "./IMassLoad";

/**
 * Give the twist of a load about a line, or 0 where the rounding of the load alone can make it.
 *
 * A contact at one point bears no twist at all, so a twist that is only rounding would let nothing stand on it.
 * Each component errs by no more than its bound, so a vector errs by no more than the root of 3 times that. The error
 * of the force turns with its arm.
 *
 * @param arm Metres from the place of the moment to the line.
 * @param share Newton metres in which the twist is told for each one about the line.
 */
export function clearTwist(
  twist: number,
  rounding: IMassLoad["rounding"],
  arm: number,
  share: number = 1,
): number {
  return rounding &&
    Math.abs(twist) <= share * Math.sqrt(3) * (rounding.moment + arm * rounding.force)
    ? 0
    : twist;
}
