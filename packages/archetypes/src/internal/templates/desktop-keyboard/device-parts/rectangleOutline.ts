import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * A rectangle with sharp corners as one ring of an extrusion: a slot or a
 * window.
 *
 * @param width Its size along X.
 * @param height Its size along Y.
 * @param centre Its middle; the origin when absent.
 * @returns Its corners, counterclockwise from the lower left.
 */
export function rectangleOutline<D extends string>(
  width: Bind<D>,
  height: Bind<D>,
  centre?: Readonly<{ x: Bind<D>; y: Bind<D> }>,
): readonly IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  D
>[] {
  const corner = (
    right: 1 | -1,
    up: 1 | -1,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, D> => {
    const x = scaled(scaled<never>(0.5, right), width);
    const y = scaled(scaled<never>(0.5, up), height);
    return centre === undefined
      ? { x, y }
      : { x: sum(centre.x, x), y: sum(centre.y, y) };
  };
  return [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
