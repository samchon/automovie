import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/AutoMovieHumanNativeScaleProfile";

/**
 * The carried jet of a scale parameter, or null for a plain function that carries none.
 *
 * @param scale Any `(station) => [a, b]` scale.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A scale built here carries `jet`, `breaks` and `constant`; any other function has no analytic derivative to read.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One guard lets a consumer keep its plain `scale` parameter type.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Never differentiates a plain function numerically; it reports the jet absent.
 * @evidence contracts/development/common.md#meaningful-documentation States the null meaning.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant member checks.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure guard schedules no work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Retains nothing.
 */
export function humanNativeScaleProfileOf(scale: (station: number) => AutoMovieVector2Tuple): AutoMovieHumanNativeScaleProfile.IScale | null {
  const carried: Partial<AutoMovieHumanNativeScaleProfile.IScale> = scale as Partial<AutoMovieHumanNativeScaleProfile.IScale>;
  return typeof carried.jet === "function" &&
    Array.isArray(carried.breaks) &&
    carried.constant !== undefined
    ? (scale as AutoMovieHumanNativeScaleProfile.IScale)
    : null;
}
