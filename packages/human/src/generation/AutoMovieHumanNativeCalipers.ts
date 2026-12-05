import type { IAutoMovieViewPart } from "@automovie/interface";

import { humanNativeCalipersRead } from "../internal/calibration/native-calipers/humanNativeCalipersRead";

/** Reads physical conic-wall calipers from actual native sources. */
export namespace AutoMovieHumanNativeCalipers {
  /**
   * Read a declared caliper on its actual native source and owned domain.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Native scalar preparation/read supplies the actual opposite signed-support distances; depth and breadth are their sums in physical mm.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One native-source admission precedes one site read.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A site outside the actual kept source domain, malformed source or unavailable scalar is refused, never replaced by another family's target or extrapolation.
   * @evidence contracts/development/common.md#meaningful-documentation Bare conic-wall calipers exclude independent relief features and clinical tape/posture claims.
   * @evidence contracts/development/implementation.md#efficient-algorithms Existing linear source preparation plus its bounded scalar reads; no loft or mesh is built.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work This narrow pure read has no cross-call cache; the caller owns its immutable source bank.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Scalar preparation has call lifetime and only two physical calipers are returned.
   */
  export function read(
    part: IAutoMovieViewPart,
    station: number,
  ): IReadResult {
    return humanNativeCalipersRead(part, station);
  }

  /** The result of `read`. */
  export interface IReadResult {
    /** The wall's extent along the section chart's `u` axis, mm. */
    depth: number;

    /** The wall's extent along the section chart's `v` axis, mm. */
    breadth: number;
  }
}
