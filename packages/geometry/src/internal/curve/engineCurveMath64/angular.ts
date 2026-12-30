import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { fieldSlopes } from "./fieldSlopes";

/**
 * Periodic scalar PCHIP slopes over angular widths.
 *
 * Each end uses one wrapped neighbour. Slopes are a third of the derivative, so
 * a span width times one is a cubic handle offset.
 */
export function angular(
  points: readonly AutoMovieVector3Tuple[],
  widths: readonly number[],
): AutoMovieVector3Tuple[] {
  const phases: number[] = [0];
  for (const w of widths) phases.push(phases.at(-1)! + w);
  const xs: number[] = [
    -widths.at(-1)!,
    ...phases,
    phases.at(-1)! + widths[0]!,
  ];
  const rows: readonly AutoMovieVector3Tuple[][] = [
    [points.at(-1)!],
    ...points.map((p: AutoMovieVector3Tuple): AutoMovieVector3Tuple[] => [p]),
    [points[0]!],
    [points[1]!],
  ];
  const derivatives: AutoMovieVector3Tuple[][] = fieldSlopes(xs, rows);
  const out: AutoMovieVector3Tuple[] = new Array<AutoMovieVector3Tuple>(
    points.length,
  );
  for (let i: number = 0; i < points.length; ++i) {
    const d: AutoMovieVector3Tuple = derivatives[i + 1]![0]!;
    out[i] = [d[0] / 3, d[1] / 3, d[2] / 3];
  }
  return out;
}
