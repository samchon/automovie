import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

/**
 * The height of a part straight through one place of it, which the compiler
 * measures between its lower and its upper surface.
 *
 * @param part The part.
 * @param x Place along `X` from the part's origin, metres.
 * @param z Place along `Z` from the part's origin, metres.
 * @returns The size of a grip that pinches the part there.
 */
export function thicknessAt<Dimension extends string>(
  part: string,
  x: Quantity<Dimension>,
  z: Quantity<Dimension>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite.IBetween, Dimension> {
  const surface = (side: 1 | -1) => ({
    part,
    cast: {
      from: {
        part,
        align: { y: side === 1 ? ("max" as const) : ("min" as const) },
        axes: "model" as const,
        offset: { x, z },
      },
      toward: { x: 0, y: -side, z: 0 },
      stop: "enter" as const,
    },
  });
  return { between: [surface(-1), surface(1)] };
}

type Quantity<Dimension extends string> = IAutoMovieModelDeclaration.IBind<
  number,
  Dimension
>;
