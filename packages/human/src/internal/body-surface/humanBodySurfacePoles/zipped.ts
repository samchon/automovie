import type { IAutoMovieHumanSurfaceContext, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanLoftMesh } from "../../../lofting/AutoMovieHumanLoftMesh";
import "../../../generation/AutoMovieHumanBodySurfaceRead";

import { holing } from "./holing";
import { leave } from "./leave";

export function zipped(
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
    | null = holing(context, target);
  if (holed === null) {
    AutoMovieHumanLoftMesh.zipper(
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
  AutoMovieHumanLoftMesh.zipper(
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
    if (key !== null) leave(context, target, key, triangle, corners);
    else context.mesh.indices.push(...triangle);
  }
}
