import type { AutoMovieMotionInvertebrate } from "../../../legged/AutoMovieMotionInvertebrate";
import { prepareAlternatingStride } from "./prepareAlternatingStride";

/**
 * Time a spider's alternating tetrapod stride.
 *
 * The first and third right feet and second and fourth left feet touch down
 * at phase 0. Their partners touch down half a stride later. The idealized
 * groups each bear for half the stride. Supply distinct effector IDs and an
 * authored rate in hertz. The `stride` clock reads film seconds and holds at
 * the ends of its window. Use its footfalls to cue a separate spider rig.
 *
 * @param props The spider's four leg pairs and stride window.
 * @returns The prepared stride clock and its eight footfalls.
 * @throws {Error} If frequency is nonpositive or end does not follow start.
 * @see {@link https://doi.org/10.1242/jeb.128.1.427 | Shultz on terrestrial spider footfalls}
 */
export function spiderTetrapod(props: AutoMovieMotionInvertebrate.ITetrapod): AutoMovieMotionInvertebrate.IStrideResult {
  return prepareAlternatingStride(props);
}
