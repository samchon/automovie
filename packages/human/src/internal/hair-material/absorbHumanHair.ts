import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieColor } from "@automovie/interface";

import { humanHairTint } from "./humanHairTint";

/**
 * Linear colour of hair with an amount of either pigment.
 *
 * Both absorb in proportion to their amount, and hair without any keeps the
 * colour of white hair.
 *
 * @reference [charbaby](https://github.com/directed-games/charbaby): the absorption of both
 *   melanins and the law of Chiang et al. from absorption to colour, at its roughness of 0.34
 *
 * @param eumelanin Amount of the brown to black pigment.
 * @param pheomelanin Amount of the yellow to red pigment.
 */
export function absorbHumanHair(
  eumelanin: number,
  pheomelanin: number,
): IAutoMovieColor {
  const { r, g, b }: IAutoMovieColor = humanHairTint("white");
  const pass = (dark: number, red: number): number =>
    AutoMovieGeometryMath.exp(
      -DEPTH * Math.sqrt(eumelanin * dark + pheomelanin * red),
    );
  return {
    r: r * pass(0.419, 0.187),
    g: g * pass(0.697, 0.4),
    b: b * pass(1.37, 1.05),
    a: 1,
    hex: null,
  };
}

/** Roughness round a hair. */
const ROUGH: number = 0.34;

/** How deep the light goes at that roughness. */
const DEPTH: number = 5.969 +
  ROUGH * (-0.215 +
    ROUGH * (2.532 +
    ROUGH * (-10.73 +
    ROUGH * (5.574 +
    ROUGH * 0.245))));
