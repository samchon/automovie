import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanFootBreadth,
  IAutoMovieHumanFootPart,
  IAutoMovieHumanToePart,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanFootBreadthMeasure } from "../../../internal/foot/foot-breadth/humanFootBreadthMeasure";

/**
 * Across support of the actual foot-plus-toe source in its metatarsal region.
 * Fixed up/across planes and explicitly affine horizontal projections reduce each side
 * guide's projection to a constant plus slope*s + scale*edge(s). The engine
 * owns critical candidates, including the both-pole angle's sine term.
 * These binary64 observations are not an interval certificate or a claim
 * about a final loft, join, tape or skeletal foot.
 */
export namespace AutoMovieHumanFootBreadth {
  /**
   * Read the host and all toes over the same closed foot-along region.
   */
  export function measure(
    foot: IAutoMovieHumanFootPart.IInput,
    toes: readonly IAutoMovieHumanToePart.IInput[],
    definition?: IAutoMovieHumanFootBreadth.IDefinition,
  ): IAutoMovieResult<IAutoMovieHumanFootBreadth.ISupport, IAutoMovieGeometryError, null> {
    return humanFootBreadthMeasure(foot, toes, definition);
  }
}
