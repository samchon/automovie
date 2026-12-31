import type { IAutoMovieEnvironmentCollisionShape } from "@automovie/interface";

import type { IEnvironmentState } from "./IEnvironmentState";

/** Bind availability to one retained layout. Only the latest static selection is kept. */
export function prepareEnvironmentScene(
  { patches, grounds, collisions }: Pick<IEnvironmentState, "patches" | "grounds" | "collisions">,
) {
  const starts = new Map<string, Map<string, number | null>>();
  const mark = (space: string, surface: string, start: number | null): void => {
    if (start !== null && !(start <= Infinity)) return;
    let times = starts.get(space);
    if (!times) starts.set(space, times = new Map());
    const known = times.get(surface);
    if (known === undefined || start === null || (known !== null && start < known))
      times.set(surface, start);
  };
  for (const { walkable, support } of patches)
    if (walkable) mark(support.spaceId, support.surfaceId, support.availableStart);
  for (const { walkable, entryId, spaceId, surface } of grounds)
    if (walkable) mark(spaceId, entryId + "/" + surface.id, surface.availableStart ?? -Infinity);

  type Shape = IAutoMovieEnvironmentCollisionShape;
  let last: readonly Shape[] | undefined;
  let since = -Infinity;
  let until = Infinity;
  return (
    at: number,
    moved: ReadonlyMap<string, readonly Shape[]>,
  ): readonly Shape[] => {
    if (!last || !(since <= at && at < until)) {
      since = -Infinity;
      until = Infinity;
      const selected: Shape[] = [];
      for (const shape of collisions) {
        const start = opening(shape);
        if (start === undefined) continue;
        if (start === null) selected.push(shape);
        else if (start <= at) {
          since = Math.max(since, start);
          selected.push(shape);
        } else until = Math.min(until, start);
      }
      if (!(at <= Infinity)) until = -Infinity;
      last = selected;
    }
    if (!moved.size) return last;
    const out = last.filter((shape) => !moved.has(shape.entryId));
    for (const shapes of moved.values())
      for (const shape of shapes) {
        const start = opening(shape);
        if (start === null || (start !== undefined && start <= at)) out.push(shape);
      }
    return out;
  };

  function opening({ geometry }: Shape): number | null | undefined {
    return geometry.kind === "ground"
      ? starts.get(geometry.spaceId)?.get(geometry.surfaceId)
      : null;
  }
}
