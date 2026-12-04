import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

export function create(): IAutoMovieHumanLoftMesh.IContext {
  return { positions: [], indices: [], groups: [] };
}
