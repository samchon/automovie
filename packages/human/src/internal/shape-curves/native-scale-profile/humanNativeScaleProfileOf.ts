import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/body/surface/AutoMovieHumanNativeScaleProfile";

/**
 * The carried jet of a scale parameter, or null for a plain function that carries none.
 *
 * @param scale Any `(station) => [a, b]` scale.
 */
export function humanNativeScaleProfileOf(
  scale: (station: number) => AutoMovieVector2Tuple,
): AutoMovieHumanNativeScaleProfile.IScale | null {
  const carried: Partial<AutoMovieHumanNativeScaleProfile.IScale> = scale as Partial<AutoMovieHumanNativeScaleProfile.IScale>;
  return typeof carried.jet === "function" &&
    Array.isArray(carried.breaks) &&
    carried.constant !== undefined
    ? (scale as AutoMovieHumanNativeScaleProfile.IScale)
    : null;
}
