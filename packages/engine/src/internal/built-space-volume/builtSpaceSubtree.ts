import type { IAutoMovieBuiltSpace } from "@automovie/interface";

import { collectParentSubtree } from "../built-topology/collectParentSubtree";

/**
 * Visit a space ID and its descendants in breadth-first discovery order,
 * including the root ID even if undeclared.
 */
export function builtSpaceSubtree(
  spaces: readonly IAutoMovieBuiltSpace[],
  root: string,
): string[] {
  return collectParentSubtree(spaces, [root]);
}
