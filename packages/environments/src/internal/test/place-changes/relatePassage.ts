import type { IPlaceRelation } from "./IPlaceRelation";
import { placePath } from "./placePath";

/** Whether one passes an opening between two rooms, and its width and height as it stands. */
export function relatePassage(path: readonly string[]): IPlaceRelation {
  return {
    name: `passage of ${placePath(path)}`,
    read: ({ compiler, environment }) => {
      const [entry, ...rest] = path;
      if (environment === null || entry === undefined) return null;
      const fixture = compiler.environment.fixture({ environment, path: [entry, ...rest] }).value;
      if (!fixture) return null;
      const graph = compiler.environment.routeGraph(environment).value;
      if (!graph) return null;
      // A shut door still has a fixture, but no traversable threshold.
      const section = graph.links.find(({ connectorId }) => connectorId === fixture.id)?.sections[0];
      const open = section !== undefined && section.surfaceId !== null;
      return [
        { value: Number(open), power: 0 },
        { value: open ? section.width : 0, power: 1 },
        { value: open ? (section.height ?? 0) : 0, power: 1 },
      ];
    },
  };
}
