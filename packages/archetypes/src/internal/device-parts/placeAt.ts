import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

/**
 * Places a part with a point of it at an offset from the model's origin, turned
 * by the stated degrees. The point is the part's own origin unless `align`
 * names one of its bounds.
 */
export function placeAt<D extends string>(
  part: string,
  offset: Readonly<Partial<Record<"x" | "y" | "z", Bind<D>>>>,
  align?: Readonly<Partial<Record<"x" | "y" | "z", "min" | "center" | "max">>>,
  turn?: Readonly<Partial<Record<"x" | "y" | "z", number>>>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, D> {
  return {
    parent: { part: null, offset, ...(turn === undefined ? {} : { turn }) },
    child: { part, ...(align === undefined ? {} : { align }) },
  };
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
