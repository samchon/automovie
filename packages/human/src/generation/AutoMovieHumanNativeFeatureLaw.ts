import type {
  AutoMovieVector2Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanNativeFeatureLawResolve } from "../internal/calibration/native-feature-law/humanNativeFeatureLawResolve";

/**
 * Resolve original material features once, taking only their directions from
 * placement. Shift is a longitudinal displacement in mm and follows the
 * window-length ratio; radial amplitude never changes it. This is an
 * independent new native feature law with a fixed invocation axis/turn, not a
 * nonlinear ambient pullback.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Original windows/control nets and placed directions have distinct owners; one declared site scale sets radial height while the material-window ratio sets longitudinal shift.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One pure pass returns the exact definitions shared by root targets, full source leaves and their reflected consumers.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Does not read an already transported window as original material data; missing placed directions and nonpositive scales/windows are refused.
 * @evidence contracts/development/common.md#meaningful-documentation Names physical units, fixed-direction scope and the distinction between height and shift.
 * @evidence contracts/development/implementation.md#efficient-algorithms One placed-name map and one pass over original control arrays use linear work/storage in features plus controls.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Borrowed control arrays remain unchanged when their owning ratio is one; callers share the resolved result for the whole invocation.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The caller owns the returned bounded feature list and changed arrays; no global cache or process retains them.
 */
export namespace AutoMovieHumanNativeFeatureLaw {
  /** Resolve placed directions and scale original material features. */
  export function resolve(
    original: readonly IAutoMovieLoftRelief[],
    placed: readonly IAutoMovieLoftRelief[],
    scale: (feature: IAutoMovieLoftRelief) => AutoMovieVector2Tuple,
    station: (s: number) => number,
  ): IAutoMovieLoftRelief[] {
    return humanNativeFeatureLawResolve(original, placed, scale, station);
  }
}
