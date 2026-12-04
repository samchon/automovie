import { AutoMovieEngineLoftTopology } from "@automovie/engine";
import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

export function cap(
  context: IAutoMovieHumanLoftMesh.IContext,
  ring: readonly number[],
  apex: number,
  top: boolean,
): void {
  AutoMovieEngineLoftTopology.cap(context.indices, ring, apex, top);
}
