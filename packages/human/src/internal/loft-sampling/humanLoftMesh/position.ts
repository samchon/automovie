import type { AutoMovieVector3Tuple, IAutoMovieHumanLoftMesh } from "@automovie/interface";

export function position(
  context: IAutoMovieHumanLoftMesh.IContext,
  index: number,
): AutoMovieVector3Tuple {
  return [
    context.positions[3 * index]!,
    context.positions[3 * index + 1]!,
    context.positions[3 * index + 2]!,
  ];
}
