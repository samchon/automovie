import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLoftMesh,
} from "@automovie/interface";

/** World position of one vertex. */
export function humanLoftMeshPosition(
  context: IAutoMovieHumanLoftMesh.IContext,
  index: number,
): AutoMovieVector3Tuple {
  return [
    context.positions[3 * index]!,
    context.positions[3 * index + 1]!,
    context.positions[3 * index + 2]!,
  ];
}
