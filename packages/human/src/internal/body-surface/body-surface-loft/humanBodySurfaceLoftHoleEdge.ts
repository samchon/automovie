import type { IAutoMovieHumanBodySurfaceLoft, IAutoMovieHumanSurfaceContext } from "@automovie/interface";

import { humanBodySurfaceLoftBoundaryLoops } from "./humanBodySurfaceLoftBoundaryLoops";

/**
 * The hole a base left round a loop: the closed edge of its left-out cells
 * nearest the loop, as vertices and their chart points; for a loop winding
 * round the cap pole, the edge ring whose mean station is the loop's
 * nearest.
 */
export function humanBodySurfaceLoftHoleEdge(
  context: IAutoMovieHumanSurfaceContext,
  baseName: string,
  loopPolygon: IAutoMovieHumanBodySurfaceLoft.HoleEdgeLoopPolygon,
  winding: boolean = false,
): IAutoMovieHumanBodySurfaceLoft.HoleEdgeResult {
  const hole: IAutoMovieHumanSurfaceContext.IHolesEntry | undefined =
    context.holes.get(baseName);
  if (hole === undefined) throw new Error(`Base ${baseName} left no hole`);
  const charts: IAutoMovieHumanSurfaceContext.IHolesEntry["charts"] =
    hole.charts;
  const loops: number[][] = humanBodySurfaceLoftBoundaryLoops(hole.cells);
  const centre: [number, number] = loopPolygon.reduce(
    (a: [number, number], p: [number, number]): [number, number] => [
      a[0] + p[0] / loopPolygon.length,
      a[1] + p[1] / loopPolygon.length,
    ],
    [0, 0],
  );
  function distance(loop: number[]): number {
    return winding
      ? Math.abs(
          loop.reduce(
            (a: number, v: number): number => a + charts.get(v)![0],
            0,
          ) /
            loop.length -
            centre[0],
        )
      : loop.reduce((a: number, v: number): number => {
          const [s, t] = charts.get(v)!;
          const dt: number = Math.atan2(
            Math.sin(t - centre[1]),
            Math.cos(t - centre[1]),
          );
          return a + Math.hypot(s - centre[0], dt * 100);
        }, 0) / loop.length;
  }
  const edge: number[] | undefined = loops.sort(
    (a: number[], b: number[]): number => distance(a) - distance(b),
  )[0];
  if (edge === undefined)
    throw new Error(`Base ${baseName} left no hole near a loop`);
  return [
    edge,
    edge.map((v: number): [number, number] => hole.charts.get(v)!),
  ];
}
