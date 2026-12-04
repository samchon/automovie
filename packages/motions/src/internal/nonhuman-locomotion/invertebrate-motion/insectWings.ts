import { AutoMovieEngineMotionWing } from "@automovie/engine";
import type { AutoMovieMotionInvertebrate } from "../../../legged/AutoMovieMotionInvertebrate";

/**
 * Stage a mirrored wing stroke for an insect or butterfly.
 *
 * `flap` and `flapGlide` stroke in elevation. `flapGlide` pauses at the
 * positive extreme when its duty is below 1. `hover` sweeps horizontally.
 * `glide` holds the wings spread. Use one stroke per side for a butterfly
 * with forewings and hindwings moving together. Sample in seconds relative
 * to the first stroke extreme. Before time zero the wing pose holds that
 * extreme. Author body travel and rig binding separately.
 *
 * Supply mass in kilograms, full span in metres and total wing area in
 * square metres. Give peak-to-peak amplitude in degrees and an observed
 * frequency in hertz when available. The kernel's default frequency uses
 * Pennycuick's cruising-bird estimate.
 *
 * @param props The wing dimensions, stroke mode and timing.
 * @returns The prepared wing poses and beat reader, or the wing kernel's
 *   refusal and correction for size, frequency, amplitude or duty.
 * @see {@link AutoMovieEngineMotionWing.prepare} for admission and sampling.
 * @see {@link https://doi.org/10.1088/1748-3182/5/2/026003 | Tanaka and Shimoyama on simple flapping in swallowtails}
 * @see {@link https://pubmed.ncbi.nlm.nih.gov/24554578/ | Nabawy and Crowther on hovering insect flight}
 */
export function insectWings(
  props: AutoMovieMotionInvertebrate.IWings,
): ReturnType<typeof AutoMovieEngineMotionWing.prepare> {
  return AutoMovieEngineMotionWing.prepare({
    ...props,
    duty: props.duty ?? 1,
  });
}
