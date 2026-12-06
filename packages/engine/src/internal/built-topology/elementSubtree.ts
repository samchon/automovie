import type { IAutoMovieBuiltElement } from "@automovie/interface";

export function elementSubtree(
  elements: readonly IAutoMovieBuiltElement[],
  roots: readonly string[],
): string[] {
  const queue: string[] = roots.filter(
    (id: string, index: number): boolean => roots.indexOf(id) === index,
  );
  for (let index: number = 0; index < queue.length; ++index)
    for (const element of elements)
      if (
        element.parent === queue[index]! &&
        !queue.includes(element.id)
      )
        queue.push(element.id);
  return queue;
}
