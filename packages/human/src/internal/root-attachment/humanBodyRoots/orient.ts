import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

import type { V } from "./V";
import { oriented } from "./oriented";

export function orient(
  mesh: IAutoMovieHumanLoftMesh.IContext,
  reference: V,
  emit: () => void,
): void {
  return oriented(mesh, reference, emit);
}
