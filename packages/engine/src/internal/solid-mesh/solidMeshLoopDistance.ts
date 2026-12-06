import type { IAutoMovieSolidMesh } from "@automovie/interface";

import { solidCycleShift } from "../solid-cycle/solidCycleShift";
import { solidMeshLoopSegment } from "./solidMeshLoopSegment";

/**
 * Measure the minimum distance over all segments.
 *
 * Optional `deltas` are the same subtractions prepared once.
 */
export function solidMeshLoopDistance(
  loop: Pick<IAutoMovieSolidMesh.ILoop, "chart">,
  u: number,
  v: number,
  E: number,
  F: number,
  G: number,
  period: number | undefined,
  deltas?: Float64Array,
): number {
  const n: number = loop.chart.length;
  let least: number = Infinity;
  for (let k: number = 0; k < n; k++) {
    const a: [number, number] = loop.chart[k]!;
    const raw: [number, number] = loop.chart[(k + 1) % n]!;
    const bv: number | undefined =
      deltas === undefined
        ? solidCycleShift(raw[1], a[1], period)
        : undefined;
    const w: number = solidCycleShift(v, a[1], period);
    least = Math.min(
      least,
      solidMeshLoopSegment(
        u - a[0],
        w - a[1],
        deltas === undefined ? raw[0] - a[0] : deltas[2 * k]!,
        deltas === undefined ? bv! - a[1] : deltas[2 * k + 1]!,
        E,
        F,
        G,
      ),
    );
  }
  return least;
}
