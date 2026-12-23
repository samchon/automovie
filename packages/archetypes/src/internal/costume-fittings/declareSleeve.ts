import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

type Value<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/**
 * An upright wall round a rectangular opening that runs through its height, as
 * the leather of a pouch or the wood of a scabbard stands round what it holds.
 *
 * The part's `+Z` is up, as `UPRIGHT` turns it, and its `X` stays the carrier's.
 *
 * @param outer Size across `X` and along the carrier's `Z`, and its height.
 * @param opening Size of the opening across `X` and along the carrier's `Z`.
 */
export function declareSleeve<D extends string>(
  id: string,
  color: string,
  outer: Readonly<{ across: Value<D>; along: Value<D>; height: Value<D> }>,
  opening: Readonly<{ across: Value<D>; along: Value<D> }>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> {
  return {
    id,
    color,
    shape: {
      type: "extrusion",
      outer: rectangle(outer),
      holes: [rectangle(opening)],
      depth: outer.height,
    },
  };
}

/** The four corners of a rectangle about the origin. */
function rectangle<D extends string>(
  size: Readonly<{ across: Value<D>; along: Value<D> }>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelOutlinePoint, D>[] {
  const x = { operator: "*", left: 0.5, right: size.across } as const;
  const y = { operator: "*", left: 0.5, right: size.along } as const;
  const left = { operator: "*", left: -0.5, right: size.across } as const;
  const down = { operator: "*", left: -0.5, right: size.along } as const;
  return [
    { x: left, y: down },
    { x, y: down },
    { x, y },
    { x: left, y },
  ];
}
