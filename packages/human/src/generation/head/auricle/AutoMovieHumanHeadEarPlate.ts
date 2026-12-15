import type {
  IAutoMovieHumanHeadEarFrame,
  IAutoMovieHumanHeadEarPlate,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadEarPlateOf } from "../../../internal/head/head-ear-plate/humanHeadEarPlateOf";

/**
 * Auricular source curves in horizontal parallel planes. Sa/sba own the entire
 * source's highest/lowest Y; their tilted chord has the supplied length. C and
 * j occupy different horizontal sections: their actual three-dimensional chord
 * is perpendicular to sa-sba and has the supplied breadth. It is not a
 * horizontal section diameter.
 *
 * At the tragal level, p2 joins an actual head-source scalp point to the
 * posterior rim along world lateral. This direction is an explicit geometric
 * convention: Cho Figure 1 names scalp distances but does not specify a
 * world-space normal formula. C is separately on the actual scalp. Its
 * 0.22-length drop, tragal run, free-end 8.3/17.3 stand and carrier thickness
 * remain declared geometric/retained conventions.
 */
export namespace AutoMovieHumanHeadEarPlate {
  /**
   * Author the plate and its named source/scalp endpoints together.
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    mass: IAutoMovieViewPart,
    f: IAutoMovieHumanHeadEarFrame.IFrame,
    side: string,
  ): IAutoMovieHumanHeadEarPlate.IOutput {
    return humanHeadEarPlateOf(plan, mass, f, side);
  }
}
