import { AutoMovieEngineMotionWing } from "@automovie/engine";

import type { AutoMovieMotionInvertebrate } from "../../../legged/AutoMovieMotionInvertebrate";

/**
 * Stage a mirrored wing stroke for an insect or butterfly.
 *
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
