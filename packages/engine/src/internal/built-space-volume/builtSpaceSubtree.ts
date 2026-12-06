import type { IAutoMovieBuiltSpace } from "@automovie/interface";

/**
 * Visit a space ID and its descendants in breadth-first discovery order,
 * including the root ID even if undeclared.
 */
export function builtSpaceSubtree(
  spaces: readonly IAutoMovieBuiltSpace[],
  root: string,
): string[] {
  const queue: string[] = [root];
  for (let index: number = 0; index < queue.length; ++index)
    for (const space of spaces)
      if (space.parent === queue[index]! && !queue.includes(space.id))
        queue.push(space.id);
  return queue;
}
