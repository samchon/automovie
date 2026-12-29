import type { IPlaceRelation } from "./IPlaceRelation";
import { placePath } from "./placePath";

/** Whether one gets from one space to another through what stands open. */
export function relateReach(from: readonly string[], to: readonly string[]): IPlaceRelation {
  return {
    name: `reach of ${placePath(to)} from ${placePath(from)}`,
    read: ({ compiler, environment }) => {
      const graph = environment && compiler.environment.routeGraph(environment).value;
      if (!environment || !graph) return null;
      const spaceOf = (path: readonly string[]): string | undefined =>
        environment.spaces.find((space) => placePath(space.path) === placePath(path))?.id;
      const [start, goal] = [spaceOf(from), spaceOf(to)];
      if (start === undefined || goal === undefined) return null;
      const sides: ReadonlyMap<string, string> = new Map(
        graph.portals.map(({ id, spaceId }) => [id, spaceId]),
      );
      const met: Set<string> = new Set([start]);
      // A set hands out what is added while it is read.
      for (const space of met)
        for (const link of graph.links) {
          if (link.sections.some(({ surfaceId }) => surfaceId === null)) continue;
          const [a, b] = [sides.get(link.from), sides.get(link.to)];
          if (a === space && b !== undefined) met.add(b);
        }
      return [{ value: Number(met.has(goal)), power: 0 }];
    },
  };
}
