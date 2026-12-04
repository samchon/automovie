import type { IAutoMovieHumanBodyRoots } from "@automovie/interface";

import { point } from "./point";

export function polygon(
  root: readonly number[],
  n: number,
  winding: number = 0,
): IAutoMovieHumanBodyRoots.PolygonResult {
  return Array.from(
    { length: n },
    (_: unknown, i: number): [number, number] => {
      const p: [number, number, number, number] = point(
        root,
        (2 * Math.PI * i) / n,
        winding,
      );
      return [p[0], p[1]];
    },
  );
}
