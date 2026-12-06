import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Whether one refusal's miss is nearer than another's: a measured miss under
 * an unmeasured one, a smaller under a larger.
 */
export function nearer(
  a: AutoMovieMotionHumanRefusal,
  b: AutoMovieMotionHumanRefusal,
): boolean {
  if (typeof a.value !== "number") return false;
  return typeof b.value !== "number" || a.value < b.value;
}
