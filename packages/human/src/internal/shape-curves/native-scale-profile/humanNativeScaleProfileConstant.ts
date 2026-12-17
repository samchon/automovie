import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/body/surface/AutoMovieHumanNativeScaleProfile";

/**
 * One ratio at every station.
 *
 * @param value Positive depth and breadth ratios.
 */
export function humanNativeScaleProfileConstant(
  value: AutoMovieVector2Tuple,
): AutoMovieHumanNativeScaleProfile.IScale {
  if (!value.every((x: number): boolean => x > 0))
    throw new Error("constant scale needs positive ratios");
  const fixed: AutoMovieVector2Tuple = [value[0], value[1]];
  const breaks: number[] = [];
  return Object.assign((): AutoMovieVector2Tuple => [fixed[0], fixed[1]], {
    jet: (): AutoMovieHumanNativeScaleProfile.IJet => ({
      value: [fixed[0], fixed[1]],
      first: [0, 0],
      second: [0, 0],
    }),
    breaks,
    constant: fixed,
  });
}
