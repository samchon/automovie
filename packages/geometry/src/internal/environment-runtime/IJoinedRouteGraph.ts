import type { IAutoMovieEnvironmentRouteGraph } from "@automovie/interface";

import type { IJoinedLinkRefusal } from "./IJoinedLinkRefusal";

/** Joined route graph at one instant indexed by adjacency for O(local) path search (#8813). */
export interface IJoinedRouteGraph {
  /** All qualified portals and active directed links across the joined space occurrences. */
  readonly graph: IAutoMovieEnvironmentRouteGraph;
  /** Adjacency list keyed by qualified departure portal id (`occurrenceId/portalId`). */
  readonly outgoing: ReadonlyMap<string, readonly IAutoMovieEnvironmentRouteGraph.ILink[]>;
  /** Optional per-instant inter-space adjacency overlay avoiding static adjacency copies (#8813). */
  readonly dynamicOutgoing?: ReadonlyMap<string, readonly IAutoMovieEnvironmentRouteGraph.ILink[]>;
  /** Refusals recorded for inter-space links that did not hold or failed body limits. */
  readonly refusals: readonly IJoinedLinkRefusal[];
}
