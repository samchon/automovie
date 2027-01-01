import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "../surface-gap/ISurfaceGapWorkspace";
import { createSurfaceGapWorkspaceFromCores } from "../surface-gap/createSurfaceGapWorkspaceFromCores";
import { prepareWrapIndex } from "./prepareWrapIndex";

/** Read each support core once for both spatial bounds and scratch capacity. */
export function prepareWrapWorkspace(
  bodies: readonly ISurfaceGapBody[],
  bars: readonly ISurfaceGapBody[],
): { index: ReturnType<typeof prepareWrapIndex>; work: ISurfaceGapWorkspace } {
  const parts: ISeparationCore[] = [];
  const index = prepareWrapIndex(bodies, parts);
  for (const bar of bars)
    if (bar.cores)
      for (const core of bar.cores) parts.push(core);
  return { index, work: createSurfaceGapWorkspaceFromCores(parts) };
}
