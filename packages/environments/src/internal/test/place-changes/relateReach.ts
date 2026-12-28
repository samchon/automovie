import type { IPlaceRelation } from "./IPlaceRelation";

/** Whether one gets from one space to another through what stands open. */
export function relateReach(from: readonly string[], to: readonly string[]): IPlaceRelation {
  return {
    name: `reach of ${to.join("/")} from ${from.join("/")}`,
    read: ({ compiler, environment }) => {
      const graph = environment && compiler.environment.routeGraph(environment).value;
      if (!environment || !graph) return null;
      const spaceOf = (path: readonly string[]): string | undefined =>
        environment.spaces.find((space) => space.path.join("/") === path.join("/"))?.id;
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
          if (b === space && a !== undefined) met.add(a);
        }
      return [{ value: Number(met.has(goal)), power: 0 }];
    },
  };
}
