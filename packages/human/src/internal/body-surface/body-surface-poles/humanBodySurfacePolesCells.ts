import type { IAutoMovieHumanSurfaceContext, IAutoMovieLoftChain } from "@automovie/interface";
import { humanBodySurfacePolesHoling } from "./humanBodySurfacePolesHoling";
import { humanBodySurfacePolesLeave } from "./humanBodySurfacePolesLeave";
import { humanLoftMeshBand } from "../../loft-sampling/loft-mesh/humanLoftMeshBand";
import "../../../generation/AutoMovieHumanBodySurfaceRead";


/**
 * Band between two rings of one phase set, leaving out every cell with a
 * corner inside one of the chain's root loops; the cells left out are
 * recorded for the join.
 */
export function humanBodySurfacePolesCells(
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
    | null = humanBodySurfacePolesHoling(context, target);
  if (holed === null) {
    humanLoftMeshBand(context.mesh, lower, upper);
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
      humanBodySurfacePolesLeave(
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
