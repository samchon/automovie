import type { IAutoMovieHumanBodyRoots } from "@automovie/interface";

import { humanBodyRootsPoint } from "./humanBodyRootsPoint";

/** The loop sampled at n uniform parameters, `[s, t]` per sample. */
export function humanBodyRootsPolygon(
  root: readonly number[],
  n: number,
  winding: number = 0,
): IAutoMovieHumanBodyRoots.PolygonResult {
  return Array.from(
    { length: n },
    (_: unknown, i: number): [number, number] => {
      const p: [number, number, number, number] = humanBodyRootsPoint(
        root,
        (2 * Math.PI * i) / n,
        winding,
      );
      return [p[0], p[1]];
    },
  );
}
