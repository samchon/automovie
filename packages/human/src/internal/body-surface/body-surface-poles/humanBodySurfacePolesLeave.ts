import type { IAutoMovieHumanSurfaceContext, IAutoMovieLoftChain } from "@automovie/interface";
import "../../../generation/AutoMovieHumanBodySurfaceRead";

/**
 * Record a left-out cell in its hole, with its corners' chart points and
 * chain.
 */
export function humanBodySurfacePolesLeave(
  context: IAutoMovieHumanSurfaceContext,
  target: IAutoMovieLoftChain,
  key: string,
  vertices: readonly number[],
  corners: readonly [number, number][],
): void {
  let hole = context.holes.get(key);
  if (hole === undefined) {
    hole = { cells: [], charts: new Map(), owners: new Map() };
    context.holes.set(key, hole);
  }
  hole.cells.push([...vertices]);
  vertices.forEach((x: number, c: number): void => {
    hole!.charts.set(x, corners[c]!);
    hole!.owners.set(x, target.name);
  });
}
