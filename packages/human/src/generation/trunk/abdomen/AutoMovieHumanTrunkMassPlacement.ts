import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanTrunkMassPlacement,
  IAutoMovieResult,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanTrunkMassPlacementOf } from "../../../internal/trunk/trunk-mass-placement/humanTrunkMassPlacementOf";

/**
 * A trunk mass's AP axis from the actual original trunk section and its
 * declared apex. A closest point on a loft is a different datum: it can move
 * the supplied height and transverse place before the protrusion is drawn.
 */
export namespace AutoMovieHumanTrunkMassPlacement {
  /**
   * Place an AP extreme without moving its height or transverse coordinate. The
   * selected front/back branch follows the source owner's convex-section
   * contract. Its existing sampled fault check rejects detected defects but is
   * not a continuous convexity certificate. The Illinois result's residual is
   * checked after its iteration limit; unsupported premises remain failures.
   */
  export function of(
    part: IAutoMovieViewPart,
    target: AutoMovieVector3Tuple,
    facing: 1 | -1,
  ): IAutoMovieResult<IAutoMovieHumanTrunkMassPlacement.IPlacement, IAutoMovieGeometryError, null> {
    return humanTrunkMassPlacementOf(part, target, facing);
  }
}
