import type { IAutoMovieEnvironmentRouteGraph } from "@automovie/interface";

import { createBinaryMinHeap } from "../priority-queue/createBinaryMinHeap";
import type { IJoinedLinkRefusal } from "./IJoinedLinkRefusal";
import type { IJoinedRouteGraph } from "./IJoinedRouteGraph";

/**
 * Find the shortest route between two qualified portals in a joined instant graph (#8813).
 *
 * Explores only edges reachable from `from` via `joined.outgoing`, so distant
 * links in unrelated components are never opened when N grows to 2N.
 */
export function routeJoinedSpaces(props: {
  readonly joined: IJoinedRouteGraph;
  readonly from: string;
  readonly to: string;
  readonly onEdgeRead?: (edge: IAutoMovieEnvironmentRouteGraph.ILink) => void;
}): {
  readonly reachable: boolean;
  readonly portals: readonly string[];
  readonly connectors: readonly string[];
  readonly length: number;
  readonly edgesRead: number;
  readonly refusals: readonly IJoinedLinkRefusal[];
} {
  if (props.from === props.to) {
    const known: boolean = props.joined.graph.portals.some((portal) => portal.id === props.from);
    return {
      reachable: known,
      portals: known ? [props.from] : [],
      connectors: [],
      length: 0,
      edgesRead: 0,
      refusals: props.joined.refusals,
    };
  }

  const dist = new Map<string, number>([[props.from, 0]]);
  const prev = new Map<
    string,
    { readonly node: string; readonly connectorId: string }
  >();
  const settled = new Set<string>();
  interface IEntry {
    readonly node: string;
    readonly cost: number;
    readonly ordinal: number;
  }
  let ordinal: number = 0;
  const frontier = createBinaryMinHeap<IEntry>(
    (a, b) => a.cost < b.cost || (a.cost === b.cost && a.ordinal < b.ordinal),
  );
  frontier.push({ node: props.from, cost: 0, ordinal: ordinal++ });
  let edgesRead: number = 0;

  while (frontier.size()) {
    const current: IEntry = frontier.pop();
    if (settled.has(current.node)) continue;
    settled.add(current.node);
    if (current.node === props.to) break;

    const visitEdges = (
      edges: readonly IAutoMovieEnvironmentRouteGraph.ILink[] | undefined,
    ): void => {
      if (!edges) return;
      for (const edge of edges) {
        ++edgesRead;
        props.onEdgeRead?.(edge);
        if (settled.has(edge.to)) continue;
        const nextCost: number = current.cost + edge.length;
        // An overflowing path still reaches the portal and can lose to a finite path later.
        const bestKnown: number | undefined = dist.get(edge.to);
        if (bestKnown === undefined || nextCost < bestKnown) {
          dist.set(edge.to, nextCost);
          prev.set(edge.to, { node: current.node, connectorId: edge.connectorId });
          frontier.push({ node: edge.to, cost: nextCost, ordinal: ordinal++ });
        }
      }
    };
    visitEdges(props.joined.outgoing.get(current.node));
    visitEdges(props.joined.dynamicOutgoing?.get(current.node));
  }

  const finalCost: number | undefined = dist.get(props.to);
  if (finalCost === undefined || finalCost === Infinity) {
    return {
      reachable: false,
      portals: [],
      connectors: [],
      length: 0,
      edgesRead,
      refusals: finalCost === Infinity
        ? [
            ...props.joined.refusals,
            {
              linkId: "",
              kind: "length",
              measured: null,
              limit: Number.MAX_VALUE,
              message: `Travel from ${props.from} to ${props.to} exceeds the representable length.`,
            },
          ]
        : props.joined.refusals,
    };
  }

  const portals: string[] = [props.to];
  const connectors: string[] = [];
  let cursor: string = props.to;
  while (cursor !== props.from) {
    const step = prev.get(cursor)!;
    connectors.push(step.connectorId);
    portals.push(step.node);
    cursor = step.node;
  }
  portals.reverse();
  connectors.reverse();

  return {
    reachable: true,
    portals,
    connectors,
    length: finalCost,
    edgesRead,
    refusals: props.joined.refusals,
  };
}
