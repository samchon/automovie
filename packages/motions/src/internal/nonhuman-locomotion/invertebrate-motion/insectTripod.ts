import type { AutoMovieMotionInvertebrate } from "../../../legged/AutoMovieMotionInvertebrate";
import { prepareAlternatingStride } from "./prepareAlternatingStride";

/**
 * Time an insect's alternating tripod stride.
 *
 * The front left, middle right and hind left touch down at phase 0. The
 * other three touch down half a stride later. The 0.5 duty factor is an
 * idealized handoff between tripods. Supply distinct effector IDs, positive
 * frequency in hertz and film seconds for `start` and optional `end`.
 * The `stride` clock holds its phase before `start` and from `end` onward.
 * The plan gives contact timing. The caller supplies any displayed poses.
 *
 * @param props The insect's three leg pairs and stride window.
 * @returns The prepared stride clock and its six footfalls.
 * @throws {Error} If frequency is nonpositive or end does not follow start.
 * @see {@link https://doi.org/10.1242/jeb.078139 | Wosnitza et al. on tripod coordination in Drosophila}
 */
export function insectTripod(props: AutoMovieMotionInvertebrate.ITripod): AutoMovieMotionInvertebrate.IStrideResult {
  return prepareAlternatingStride(props);
}
