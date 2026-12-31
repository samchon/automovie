import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRouteManner,
} from "@automovie/interface";

import type { ILinkRouteOutgoing } from "./ILinkRouteOutgoing";
import { sectionSupport } from "./sectionSupport";

/** Qualify route endpoints once and defer link partitioning until a nonempty trip. */
export function prepareLinkRouteGraph(graph: IAutoMovieEnvironmentRouteGraph): {
  readonly graph: IAutoMovieEnvironmentRouteGraph;
  readonly portalIndex: ReadonlyMap<string, number>;
  readonly spacePortals: ReadonlyMap<string, readonly number[]>;
  readonly outgoing: () => ReadonlyMap<number, ILinkRouteOutgoing>;
} {
  type Support = IAutoMovieRouteManner.Support;

  const portalIndex = new Map<string, number>();
  const spacePortals = new Map<string, number[]>();
  const portals = graph.portals;
  for (let i: number = 0; i < portals.length; ++i) {
    const portal = portals[i]!;
    portalIndex.set(portal.id, i);
    const peers = spacePortals.get(portal.spaceId);
    if (peers) peers.push(i);
    else spacePortals.set(portal.spaceId, [i]);
  }

  let prepared: ReadonlyMap<number, ILinkRouteOutgoing> | undefined;
  function outgoing(): ReadonlyMap<number, ILinkRouteOutgoing> {
    if (prepared) return prepared;
    const index = new Map<number, ILinkRouteOutgoing>();
    for (const link of graph.links) {
      const src: number | undefined = portalIndex.get(link.from);
      if (src === undefined || !portalIndex.has(link.to)) continue;
      let row = index.get(src);
      if (!row) {
        row = { all: [], bySupport: new Map() };
        index.set(src, row);
      }
      row.all.push(link);
      let required: Support = "floor";
      for (const section of link.sections) {
        required = sectionSupport(section);
        if (required !== "floor") break;
      }
      const bucket = row.bySupport.get(required);
      if (bucket) bucket.push(link);
      else row.bySupport.set(required, [link]);
    }
    prepared = index;
    return prepared;
  }

  return Object.freeze({ graph, portalIndex, spacePortals, outgoing });
}
