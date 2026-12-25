import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";

/**
 * The rim of a pocket as one ring of an extrusion: a wall down both sides and
 * across the bottom, open at `+Y`, centred on the origin.
 *
 * @param width Its outer size along X.
 * @param height Its outer size along Y.
 * @param wall Thickness of the walls, less than half of the width.
 * @returns Its eight corners, counterclockwise from the lower left.
 */
export function pocketOutline<D extends string>(
  width: Bind<D>,
  height: Bind<D>,
  wall: Bind<D>,
): readonly IAutoMovieModelDeclaration.IBind<
  Pick<IAutoMovieVector3, "x" | "y">,
  D
>[] {
  const x = scaled(0.5, width);
  const y = scaled(0.5, height);
  const inside = difference(x, wall);
  const floor = scaled(-1, difference(y, wall));
  return [
    { x: scaled(-1, x), y: scaled(-1, y) },
    { x, y: scaled(-1, y) },
    { x, y },
    { x: inside, y },
    { x: inside, y: floor },
    { x: scaled(-1, inside), y: floor },
    { x: scaled(-1, inside), y },
    { x: scaled(-1, x), y },
  ];
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
