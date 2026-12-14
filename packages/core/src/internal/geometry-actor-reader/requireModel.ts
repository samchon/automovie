import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieGeometryActorReader,
} from "@automovie/interface";

/** Pair a scene node with the compiled model it references. */
export function requireModel(
  compiled: IAutoMovieCompiledShotSource,
  node: IAutoMovieGeometryActorReader.ICompiledActor["node"],
): IAutoMovieGeometryActorReader.ICompiledActor {
  const model: IAutoMovieGeometryActorReader.ICompiledActor["model"] | undefined =
    compiled.models.find((item) => item.id === node.model);
  if (model === undefined)
    throw new Error(
      `Actor "${node.id}" references missing model "${node.model}" in shot "${compiled.shot.id}". Recompile corrected source.`,
    );
  return { compiled, node, model };
}
