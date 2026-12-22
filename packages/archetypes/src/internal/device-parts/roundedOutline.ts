import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** Straight edges each rounded corner is drawn with. */
const CORNER_EDGES = 3;

/**
 * A rectangle with rounded corners as one ring of an extrusion.
 *
 * @param width Its size along X.
 * @param height Its size along Y.
 * @param corner Radius of its corners, less than half of either size.
 * @param centre Its middle; the origin when absent.
 * @returns Its corner arcs, counterclockwise from the upper right.
 */
export function roundedOutline<D extends string>(
  width: Bind<D>,
  height: Bind<D>,
  corner: Bind<D>,
  centre?: Readonly<{ x: Bind<D>; y: Bind<D> }>,
): readonly IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  D
>[] {
  const x = difference(scaled(0.5, width), corner);
  const y = difference(scaled(0.5, height), corner);
  const place = (middle: Bind<D> | undefined, shift: Bind<D>): Bind<D> =>
    middle === undefined ? shift : sum(middle, shift);
  const arc = (
    right: 1 | -1,
    up: 1 | -1,
    from: number,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, D> => ({
    center: {
      x: place(centre?.x, scaled(right, x)),
      y: place(centre?.y, scaled(up, y)),
    },
    radii: { x: corner, y: corner },
    from,
    to: from + 90,
    segments: CORNER_EDGES,
  });
  return [arc(1, 1, 0), arc(-1, 1, 90), arc(-1, -1, 180), arc(1, -1, 270)];
}
