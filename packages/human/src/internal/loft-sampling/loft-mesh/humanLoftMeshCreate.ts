import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

/** Empty buffers. */
export function humanLoftMeshCreate(): IAutoMovieHumanLoftMesh.IContext {
  return { positions: [], indices: [], groups: [] };
}
