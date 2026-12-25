import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import { HUMAN_IRIS_PALETTE } from "./HUMAN_IRIS_PALETTE";
import type { IHumanIrisPalette } from "./IHumanIrisPalette";

/**
 * Albedo of an iris that a word names or that states its own colours. No other place turns
 * the word into colours. `settleHumanSkinFinish` has replaced a colour that is not known.
 */
export function resolveHumanIris(
  iris: IAutoMovieHumanPigmentation["iris"],
): IHumanIrisPalette {
  if (typeof iris === "string") return HUMAN_IRIS_PALETTE[iris];
  const linear = (hex: string): readonly [number, number, number] => {
    const { r, g, b }: ReturnType<typeof AutoMovieGeometryMath.srgbHexToLinearColor> =
      AutoMovieGeometryMath.srgbHexToLinearColor(hex);
    return [r, g, b];
  };
  return { stroma: linear(iris.outer), collarette: linear(iris.inner) };
}
