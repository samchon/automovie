import type { IAutoMovieBuiltElement } from "@automovie/interface";

import { collectParentSubtree } from "./collectParentSubtree";

export function elementSubtree(
  elements: readonly IAutoMovieBuiltElement[],
  roots: readonly string[],
): string[] {
  return collectParentSubtree(elements, roots);
}
