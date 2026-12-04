import { AutoMovieEngineLoftTopology } from "@automovie/engine";
import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

export function zipper(
  context: IAutoMovieHumanLoftMesh.IContext,
  lower: readonly number[],
  lowerPhases: readonly number[],
  upper: readonly number[],
  upperPhases: readonly number[],
): void {
  AutoMovieEngineLoftTopology.zipper(
    context.indices,
    lower,
    lowerPhases,
    upper,
    upperPhases,
  );
}
