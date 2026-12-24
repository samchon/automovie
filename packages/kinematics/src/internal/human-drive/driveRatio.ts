import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieAffordanceCoupling as Coupling } from "@automovie/interface";

import { upper } from "./upper";

// The geometry reader interpolates each transmission table linearly.
// Its largest absolute secant also bounds spans that cross several rows.
export function driveRatio(edge: Coupling, reverse: boolean): number {
  if (edge.type === "ratio")
    return reverse ? upper(1 / Math.abs(edge.ratio)) : Math.abs(edge.ratio);
  let factor: number = 0;
  for (let i: number = 1; i < edge.table.length; ++i) {
    const a: Coupling.IPoint = edge.table[i - 1]!;
    const b: Coupling.IPoint = edge.table[i]!;
    const x: number = Math.abs(b.leader - a.leader);
    const y: number = Math.abs(b.follower - a.follower);
    const rise: number = reverse ? x : y;
    const run: number = reverse ? y : x;
    if (!(run <= Number.MAX_VALUE && run > Number.MIN_VALUE)) return Infinity;
    if (rise)
      factor =
        Math.max(factor, upper(upper(rise) / Math3.adjacentFloat64(run, false)));
  }
  return factor;
}
