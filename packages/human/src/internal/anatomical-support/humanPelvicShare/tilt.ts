import { SHARE } from "./SHARE";
import { EXTENSION } from "./EXTENSION";

export function tilt(left: number, right: number): number {
  // The share of the larger flexion, bounded so the less flexed thigh keeps
  // its world direction within its hip's extension range (derived); the
  // skeleton turns the pelvis back by this about its flexion axis.
  return Math.max(
    0,
    Math.min(SHARE * Math.max(left, right), Math.min(left, right) + EXTENSION),
  );
}
