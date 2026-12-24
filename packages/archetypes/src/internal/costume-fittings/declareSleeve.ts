import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

/**
 * An upright wall round a rectangular opening that runs through its height, as
 * the leather of a pouch or the wood of a scabbard stands round what it holds.
 *
 * The part's `+Z` is up, as `UPRIGHT` turns it, and its `X` stays the carrier's.
 *
 * @param outer Size across `X` and along the carrier's `Z`, and its height.
 * @param wall Thickness round the opening. One that fills it is reported.
 */
export function declareSleeve<D extends string>(
  id: string,
  color: string,
  outer: Readonly<{ across: Value<D>; along: Value<D>; height: Value<D> }>,
  wall: Value<D>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> {
  return {
    id,
    color,
    shape: {
      type: "extrusion",
      outer: rectangle(outer),
      wall: { thickness: wall },
      depth: outer.height,
    },
  };
}

type Value<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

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
