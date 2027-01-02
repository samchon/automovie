import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { createSurfaceGapWorkspaceFromCores } from "./createSurfaceGapWorkspaceFromCores";

/** Create buffers for every pair of the given surfaces. */
export function createSurfaceGapWorkspace(
  bodies: readonly ISurfaceGapBody[],
): ISurfaceGapWorkspace {
  return createSurfaceGapWorkspaceFromCores(
    bodies.flatMap(({ cores }): readonly ISeparationCore[] => cores ?? []),
  );
}
