import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { IAutoMovieHumanSurfaceContext, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanLoftMesh } from "../../../lofting/AutoMovieHumanLoftMesh";

export function ringVertices(
  context: IAutoMovieHumanSurfaceContext,
  target: IAutoMovieLoftChain,
  station: number,
  phases: readonly number[],
): number[] {
  const chain: number = context.indices.get(target.name)!;
  for (const t of phases) context.coordinates.push(chain, station, t);
  return AutoMovieHumanLoftMesh.vertices(
    context.mesh,
    AutoMovieEngineLoftChain.ring(target, station, phases),
  );
}
