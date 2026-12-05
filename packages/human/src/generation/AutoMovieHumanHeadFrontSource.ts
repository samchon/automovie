import type {
  IAutoMovieHumanHeadFrontSource,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewAxis,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadFrontSourceOf } from "../internal/head/head-front-source/humanHeadFrontSourceOf";

/**
 * The head's actual front scalar, composed in one crown-root clock.
 * The neck's source and the independently prepared upper head own the
 * bridge's endpoint jets. Clinical C is a population tangent construction,
 * not an additional individual skin point or an invented flat skin jet.
 *
 * @evidence contracts/common.md#principled-implementation Reuses engine scalar preparations and their actual parameter jets; complete shared-jet restrictions preserve each cubic/quintic span in the same clock.
 * @evidence contracts/common.md#clear-and-simple-design One author returns the original front outline consumed by the mass, its section constraints and the production view.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Uses no fitted mesh, private loft, derivative estimate, clinical-point clamp or failed-source fallback.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes the source's geometric handover, original clock and anatomical endpoints from cohort means.
 * @evidence contracts/performance.md#efficient-algorithms Three bounded scalar preparations and one pass through the existing stations replace repeated profile handovers.
 * @evidence contracts/performance.md#reuse-equivalent-work Borrows the prepared neck radius and actual axis; the upper and bridge sources each prepare once.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Every preparation is call-owned; only numeric original knots escape, without a cache or retained callback.
 */
export namespace AutoMovieHumanHeadFrontSource {
  /**
   * Compose the retained lower source, one regular bridge and the upper head.
   * The upper scalar is the original root-parameter spline of its anatomical
   * values, not an asserted exact replay of the analytic median between knots.
   *
   * @param plan Shared layout in calibration mm.
   * @param axis Actual original level-plane origin and basis.
   * @param sites Complete increasing mass stations with their original ids.
   * @param radius Already prepared actual neck source; absent only on a layout without neck curves.
   * @returns One source with complete normalized parameter jets at every knot.
   *
   * @evidence contracts/common.md#principled-implementation Reads actual endpoint jets from the two owning scalar fields, joins them in the identical root clock and scales jets by the complete output span and its square.
   * @evidence contracts/common.md#clear-and-simple-design The returned declaration is the sole front scalar for original viewing, native sections and lofting.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts No population C point, physical-pole derivative, surrogate curve or independent natural derivative is inserted into the composed field.
   * @evidence contracts/common.md#meaningful-documentation Names the legacy constant prototype separately from the required current neck source and states the between-knot authority.
   * @evidence contracts/performance.md#efficient-algorithms Each source is prepared once; station reads use the engine's indexed quintic or natural reader.
   * @evidence contracts/performance.md#reuse-equivalent-work The caller's radius and axis are borrowed unchanged and all final knots reuse those prepared fields.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns copied scalar records; temporary readers and spline preparations end with this call.
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    axis: IAutoMovieViewAxis.IAxis,
    sites: readonly IAutoMovieHumanHeadFrontSource.Site[],
    radius: IAutoMovieViewOutline.IOutline | null,
  ): IAutoMovieViewPart.IOutline {
    return humanHeadFrontSourceOf(plan, axis, sites, radius);
  }
}
