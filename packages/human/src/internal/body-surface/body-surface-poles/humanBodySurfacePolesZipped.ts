import type { IAutoMovieHumanSurfaceContext, IAutoMovieLoftChain } from "@automovie/interface";
import { humanBodySurfacePolesHoling } from "./humanBodySurfacePolesHoling";
import { humanBodySurfacePolesLeave } from "./humanBodySurfacePolesLeave";
import { humanLoftMeshZipper } from "../../loft-sampling/loft-mesh/humanLoftMeshZipper";
import "../../../generation/AutoMovieHumanBodySurfaceRead";


/**
 * Zipper between two rings of different phase sets (a child's band next to
 * the ring it inherits), leaving out every triangle with a corner inside one
 * of the chain's root loops, as {@link cells} does for a band. A trim that
 * spans the ring two chains share reaches into this band, so the opening's
 * hole runs on across the ring without a strip of skin left in it.
 */
export function humanBodySurfacePolesZipped(
  context: IAutoMovieHumanSurfaceContext,
  target: IAutoMovieLoftChain,
  lower: readonly number[],
  lowerPhases: readonly number[],
  upper: readonly number[],
  upperPhases: readonly number[],
  s0: number,
  s1: number,
): void {
  const holed:
    | ((corners: readonly [number, number][]) => string | null)
    | null = humanBodySurfacePolesHoling(context, target);
  if (holed === null) {
    humanLoftMeshZipper(
      context.mesh,
      lower,
      lowerPhases,
      upper,
      upperPhases,
    );
    return;
  }

  // Every ring vertex's chart point, then the zipper's triangles sorted
  // into the skin and the holes.
  const charts: Map<number, [number, number]> = new Map();
  lower.forEach((v: number, i: number): void => {
    charts.set(v, [s0, lowerPhases[i]!]);
  });
  upper.forEach((v: number, i: number): void => {
    charts.set(v, [s1, upperPhases[i]!]);
  });
  const start: number = context.mesh.indices.length;
  humanLoftMeshZipper(
    context.mesh,
    lower,
    lowerPhases,
    upper,
    upperPhases,
  );
  const made: number[] = context.mesh.indices.splice(start);
  for (let k: number = 0; k < made.length; k += 3) {
    const triangle: number[] = [made[k]!, made[k + 1]!, made[k + 2]!];
    const corners: [number, number][] = triangle.map(
      (v: number): [number, number] => charts.get(v)!,
    );
    const key: string | null = holed(corners);
    if (key !== null) humanBodySurfacePolesLeave(context, target, key, triangle, corners);
    else context.mesh.indices.push(...triangle);
  }
}
