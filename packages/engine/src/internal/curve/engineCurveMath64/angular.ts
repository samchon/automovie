import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { slopes } from "./slopes";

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
  const rows: AutoMovieVector3Tuple[] = [
    points.at(-1)!,
    ...points,
    points[0]!,
    points[1]!,
  ];
  const out: AutoMovieVector3Tuple[] = points.map(
    (): AutoMovieVector3Tuple => [0, 0, 0],
  );
  for (let k: number = 0; k < 3; k++) {
    const d: number[] = slopes(
      xs,
      rows.map((p: AutoMovieVector3Tuple): number => p[k]!),
    );
    out.forEach((p: AutoMovieVector3Tuple, i: number): void => {
      p[k] = d[i + 1]! / 3;
    });
  }
  return out;
}
