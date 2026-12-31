import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

/**
 * The grip is a knot at the bottom of the rope. Both halves of the parabola
 * have a horizontal tangent there, with their handles halfway to each post.
 */
export function saggingRope<D extends string>(
  run: IAutoMovieModelDeclaration.IBind<number, D>,
  sag: IAutoMovieModelDeclaration.IBind<number, D>,
) {
  return [
    { x: scaled(-0.5, run), y: sag, z: 0 },
    { bow: { x: scaled(-0.25, run), y: 0 } },
    { x: 0, y: 0, z: 0 },
    { bow: { x: scaled(0.25, run), y: 0 } },
    { x: scaled(0.5, run), y: sag, z: 0 },
  ] as const;
}
