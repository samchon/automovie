import type { IPlaceRelation } from "./IPlaceRelation";
import { placePath } from "./placePath";
import { routeCart } from "./routeCart";

/** Whether a 0.75 m wide cart with a 1.5 m load can travel between the two spaces. */
export function relateReach(from: readonly string[], to: readonly string[]): IPlaceRelation {
  return {
    name: `reach of ${placePath(to)} from ${placePath(from)}`,
    read: ({ compiler, environment }) => {
      if (!environment) return null;
      const spaceOf = (path: readonly string[]): string | undefined =>
        environment.spaces.find((space) => placePath(space.path) === placePath(path))?.id;
      const [start, goal] = [spaceOf(from), spaceOf(to)];
      if (start === undefined || goal === undefined) return null;
      const route = compiler.environment.linkRoute({
        environment, from: start, to: goal, body: routeCart(0.375, 0.75),
      });
      if (!route.success) {
        if (route.value !== null || route.errors.length !== 1 || route.errors[0]!.kind !== "disconnected")
          return null;
        return [{ value: 0, power: 0 }];
      }
      const graph = compiler.environment.routeGraph(environment);
      if (!graph.success) return null;
      for (const piece of route.value.pieces) {
        const edge = graph.value.links.find(({ connectorId, from, to }) =>
          connectorId === piece.connectorId && from === piece.from && to === piece.to);
        if (!edge || edge.sections.some(({ surfaceId }) => surfaceId === null)) return null;
      }
      return [{ value: 1, power: 0 }];
    },
  };
}
