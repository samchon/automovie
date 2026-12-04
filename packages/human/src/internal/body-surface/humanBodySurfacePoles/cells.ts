import type { IAutoMovieHumanSurfaceContext, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanLoftMesh } from "../../../lofting/AutoMovieHumanLoftMesh";
import "../../../generation/AutoMovieHumanBodySurfaceRead";

import { holing } from "./holing";
import { leave } from "./leave";

export function cells(
  context: IAutoMovieHumanSurfaceContext,
  target: IAutoMovieLoftChain,
  lower: readonly number[],
  upper: readonly number[],
  s0: number,
  s1: number,
  phases: readonly number[],
): void {
  const holed:
    | ((corners: readonly [number, number][]) => string | null)
    | null = holing(context, target);
  if (holed === null) {
    AutoMovieHumanLoftMesh.band(context.mesh, lower, upper);
    return;
  }
  const n: number = lower.length;
  for (let i: number = 0; i < n; i++) {
    const j: number = (i + 1) % n;
    const corners: [number, number][] = [
      [s0, phases[i]!],
      [s0, phases[j]!],
      [s1, phases[j]!],
      [s1, phases[i]!],
    ];
    const key: string | null = holed(corners);
    if (key !== null) {
      leave(
        context,
        target,
        key,
        [lower[i]!, lower[j]!, upper[j]!, upper[i]!],
        corners,
      );
      continue;
    }
    context.mesh.indices.push(lower[i]!, upper[i]!, lower[j]!);
    context.mesh.indices.push(lower[j]!, upper[i]!, upper[j]!);
  }
}
