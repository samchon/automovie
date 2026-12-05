import type {
  IAutoMovieHumanHeadEarFrame,
  IAutoMovieHumanHeadEarPlate,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadEarPlateOf } from "../internal/head/head-ear-plate/humanHeadEarPlateOf";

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
 *
 * @evidence contracts/common.md#principled-implementation Separates global sa/sba extrema, the tilted c-j chord and the actual scalp-to-rim p2 endpoints.
 * @evidence contracts/common.md#clear-and-simple-design One horizontal chart and original coordinate records supply the plate and its relief paths.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Uses no unused centre placement, parent-foot move, normal-projection substitution or reference fit.
 * @evidence contracts/common.md#meaningful-documentation Names the independent measurement sites and the remaining placement/shape conventions.
 * @evidence contracts/performance.md#efficient-algorithms Two original scalp readers retain their scalar-admission/inversion costs; fixed named-input construction and linear plate admission precede deferred section queries at prepared scalar/axis lookup costs with fixed native geometry.
 * @evidence contracts/performance.md#reuse-equivalent-work The same original plate supplies all ridge-path readers.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns caller-owned sources and no global head cache.
 */
export namespace AutoMovieHumanHeadEarPlate {
  /**
   * Author the plate and its named source/scalp endpoints together.
   *
   * @evidence contracts/common.md#principled-implementation Constructs c-j as B*q, with q perpendicular to the independently closed sa-sba chord; places p2 from the identical head source on a declared lateral line.
   * @evidence contracts/common.md#clear-and-simple-design Axis coordinates and support records are the authoritative original curves, evaluated through the engine owner.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Never identifies a tilted-axis pole with a world-height extremum or treats a local vector projection as a scalp distance.
   * @evidence contracts/common.md#meaningful-documentation States horizontal authoring, cross-station measurement and retained fairing conventions.
   * @evidence contracts/performance.md#efficient-algorithms Fixed named-input interpolation and linear section assembly/admission follow two original scalp reads at their owners' costs. Deferred section/guide queries retain prepared scalar/axis lookup costs and fixed native-quarter work.
   * @evidence contracts/performance.md#reuse-equivalent-work One prepared original width serves each point reader.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Source closures belong to the returned plate and are released with it.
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
