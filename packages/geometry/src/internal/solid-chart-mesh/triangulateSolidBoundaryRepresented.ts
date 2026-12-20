import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { ITriangulateSolidBoundaryCorner } from "./ITriangulateSolidBoundaryCorner";
import { representedSolidChartTriangle } from "./representedSolidChartTriangle";

/*
 * Test the actual output cover, preserving every vertex rather than clipping an
 * unrepresentable sliver.
 */
export function triangulateSolidBoundaryRepresented(
  a: ITriangulateSolidBoundaryCorner,
  b: ITriangulateSolidBoundaryCorner,
  c: ITriangulateSolidBoundaryCorner,
  period: number | undefined,
  indexed: boolean,
  phaseLimit: number,
): boolean {
  const lifts: [number, number] = [b.lift - a.lift, c.lift - a.lift];
  const points: Readonly<AutoMovieVector2Tuple>[] = [
    a.original,
    [b.original[0], b.original[1] + lifts[0] * (period ?? 0)],
    [c.original[0], c.original[1] + lifts[1] * (period ?? 0)],
  ];
  const span: number =
    Math.max(points[0]![1], points[1]![1], points[2]![1]) -
    Math.min(points[0]![1], points[1]![1], points[2]![1]);
  return span <= phaseLimit &&
    representedSolidChartTriangle(points, period, indexed);
}
