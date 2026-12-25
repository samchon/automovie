import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { rectangleOutline } from "../device-parts/rectangleOutline";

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
      outer: rectangleOutline(outer.across, outer.along),
      wall: { thickness: wall },
      depth: outer.height,
    },
  };
}

type Value<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
