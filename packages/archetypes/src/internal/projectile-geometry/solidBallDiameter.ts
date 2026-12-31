import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * Diameter of a solid ball by its mass and its specific gravity, which is counted against
 * water of 1000 kg in each cubic metre. The roots are taken apart, so that a volume
 * between them can neither overflow nor vanish.
 *
 * @param mass Its mass, kilograms.
 * @param gravity Its specific gravity.
 * @returns The declared diameter, metres.
 * @reference [Newton](https://github.com/newton-physics/newton): the mass of a solid
 *   sphere, inverted
 */
export function solidBallDiameter<D extends string>(
  mass: IAutoMovieModelDeclaration.IBind<number, D>,
  gravity: IAutoMovieModelDeclaration.IBind<number, D>,
): IAutoMovieModelDeclaration.IArithmetic<D> {
  return {
    operator: "/",
    left: {
      operator: "*",
      left: {
        function: "cbrt",
        of: { operator: "/", left: 6, right: { operator: "*", left: Math.PI, right: 1000 } },
      },
      right: { function: "cbrt", of: mass },
    },
    right: { function: "cbrt", of: gravity },
  };
}
