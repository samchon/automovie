import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLoftMesh,
} from "@automovie/interface";

import { humanBodyRootsOriented } from "./humanBodyRootsOriented";

/** {@link oriented}, for openings. */
export function humanBodyRootsOrient(
  mesh: IAutoMovieHumanLoftMesh.IContext,
  reference: AutoMovieVector3Tuple,
  emit: () => void,
): void {
  return humanBodyRootsOriented(mesh, reference, emit);
}
