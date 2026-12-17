import type { IAutoMovieGarmentSeam } from "@automovie/interface";

/** Match entire edges in opposite boundary order. */
export function shirtSeam(
  id: string,
  a: string,
  b: string,
  edge: string,
  other: string = edge,
): IAutoMovieGarmentSeam {
  return {
    id,
    a: [{ panel: a, edge, from: 0, to: 1 }],
    b: [{ panel: b, edge: other, from: 1, to: 0 }],
  };
}
