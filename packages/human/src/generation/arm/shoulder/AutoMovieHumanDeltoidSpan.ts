import type { IAutoMovieHumanArmPiece } from "@automovie/interface";

import { HUMAN_DELTOID_SPAN_ROOT } from "../../../internal/arm/deltoid-span/HUMAN_DELTOID_SPAN_ROOT";
import { HUMAN_DELTOID_SPAN_ROOT_GIRTH } from "../../../internal/arm/deltoid-span/HUMAN_DELTOID_SPAN_ROOT_GIRTH";
import { humanDeltoidSpanInsertion } from "../../../internal/arm/deltoid-span/humanDeltoidSpanInsertion";

/**
 * The deltoid span: the upper arm from the arm's first own section, below the
 * trunk's scye ring, to the deltoid insertion.
 *
 * Gray 1918 puts the deltoid's insertion, the deltoid tuberosity, at the middle
 * of the lateral humerus. This span instead uses an acromion-to-elbow midpoint
 * projection; neither that convention nor the active half-AR proxy
 * independently locates olecranon or a measured deltoid insertion.
 */
export namespace AutoMovieHumanDeltoidSpan {
  /** Share of the humerus' joint-centre length where the span's first row stands. */
  export const ROOT = HUMAN_DELTOID_SPAN_ROOT;

  /** Upper arm girth at {@link ROOT} over the biceps girth. It still awaits a published source. */
  export const ROOT_GIRTH = HUMAN_DELTOID_SPAN_ROOT_GIRTH;

  /**
   * Walk length of the insertion: midway between the acromion, which stands
   * the actual downward projection above the shoulder centre, and the elbow
   * centre. This retained proxy is distinct from the active half-AR site.
   *
   * @param inputs The fixed inputs.
   */
  export function insertion(inputs: IAutoMovieHumanArmPiece.IInputs): number {
    return humanDeltoidSpanInsertion(inputs);
  }
}
