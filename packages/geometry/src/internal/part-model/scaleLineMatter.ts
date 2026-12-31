import type { IAutoMovieModelLine } from "@automovie/interface";

/**
 * State how a cross section resists when it is drawn at another size in the same material.
 *
 * It stretches by its area, which grows by the square of the factor, and bends and twists by
 * its second moments of area, which grow by the fourth power. Its damping stays as stated.
 *
 * @param factor Size of the drawn section over that of the stated one.
 */
export function scaleLineMatter<
  Matter extends Pick<IAutoMovieModelLine.IMatter, "stretch" | "bend" | "twist">,
>(matter: Matter, factor: number): Matter {
  const area: number = factor * factor;
  const second: number = area * area;
  return {
    ...matter,
    stretch: matter.stretch === null ? null : matter.stretch * area,
    bend: matter.bend * second,
    twist: matter.twist * second,
  };
}
