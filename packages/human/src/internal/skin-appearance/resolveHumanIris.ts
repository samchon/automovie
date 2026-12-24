import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import { HUMAN_IRIS_PALETTE } from "./HUMAN_IRIS_PALETTE";
import type { IHumanIrisPalette } from "./IHumanIrisPalette";

/**
 * Albedo of an iris that a word names or that states its own colours. No other place turns
 * the word into colours.
 *
 * @throws RangeError for a word that names no iris.
 * @throws Error for a colour that is no `#RRGGBB`.
 */
export function resolveHumanIris(
  iris: IAutoMovieHumanPigmentation["iris"],
): IHumanIrisPalette {
  if (typeof iris === "string") {
    if (!Object.hasOwn(HUMAN_IRIS_PALETTE, iris))
      throw new RangeError("Iris colour outside the pigmentation contract");
    return HUMAN_IRIS_PALETTE[iris];
  }
  const linear = (hex: string): readonly [number, number, number] => {
    const { r, g, b }: ReturnType<typeof AutoMovieGeometryMath.srgbHexToLinearColor> =
      AutoMovieGeometryMath.srgbHexToLinearColor(hex);
    return [r, g, b];
  };
  return { stroma: linear(iris.outer), collarette: linear(iris.inner) };
}
