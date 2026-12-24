import type { IAutoMovieColor, IAutoMovieMaterial } from "@automovie/interface";

/**
 * Pigment inside a hair, from the colour that a head of such hair shows.
 *
 * Light meets many hairs before it leaves a head, so the head is far darker and more
 * coloured than one hair is.
 *
 * The divisor is 5.89 at the roughness of 0.30 that gives 12.2 degrees around the hair.
 *
 * @reference [Chiang et al. 2016](https://doi.org/10.1111/cgf.12830): the fitted square of the logarithm
 *
 * @param tint Linear colour of the head of hair.
 * @returns Absorption over a path of one radius.
 */
export function absorbHumanHair({ r, g, b }: IAutoMovieColor): IAutoMovieMaterial.IFibreAbsorption {
  const absorb = (value: number): number => (Math.log(Math.min(1, Math.max(0.0005, value))) / DIVISOR) ** 2;
  return { r: absorb(r), g: absorb(g), b: absorb(b) };
}

/** The source's polynomial of the roughness around the hair, at 0.30. */
const DIVISOR: number = 5.89;
