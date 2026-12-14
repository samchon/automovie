import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieDrawingView,
} from "@automovie/interface";

export function drawingIncludedSpaces(
  environment: IAutoMovieBuiltEnvironment,
  view: IAutoMovieDrawingView,
): Set<string> | null {
  if (view.spaces.length === 0) return null;
  const children: Map<string, string[]> = new Map();
  for (const space of environment.spaces) {
    if (space.parent === null) continue;
    const siblings: string[] | undefined = children.get(space.parent);
    if (siblings === undefined) children.set(space.parent, [space.id]);
    else siblings.push(space.id);
  }
  const included: Set<string> = new Set(view.spaces);
  const queue: string[] = [...included];
  for (let index: number = 0; index < queue.length; ++index)
    for (const child of children.get(queue[index]!) ?? [])
      if (!included.has(child)) {
        included.add(child);
        queue.push(child);
      }
  return included;
}
