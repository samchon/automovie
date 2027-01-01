import type { IEnvironmentLinkState } from "./IEnvironmentLinkState";
import type { IJoinedLinkRefusal } from "./IJoinedLinkRefusal";
import type { IJoinedRouteGraph } from "./IJoinedRouteGraph";

/**
 * Once-prepared qualified route graph and static portal-component adjacency
 * across separately declared space occurrences (#8813).
 *
 * Reuses static portals, internal links, sections, and adjacency across
 * instants without copying them and holds no module-level state.
 */
export interface IPreparedEnvironmentLinks {
  /** Resolve a literal declared pair, including inactive moving endpoints. */
  readonly portalId: (occurrenceId: string, portalId: string) => string | undefined;
  /** Whether a legacy spelling names more than one pair in this preparation. */
  readonly isAmbiguousPortalId: (id: string) => boolean;
  /**
   * Evaluate every declared inter-space link at `state` in declaration order,
   * preserving global refusals without rebuilding static space adjacency.
   */
  at(state: IEnvironmentLinkState): IJoinedRouteGraph;

  /** Evaluate the components requested by one route, retaining the static adjacency. */
  graphAt(props: {
    readonly from: string;
    readonly to: string;
    readonly state: IEnvironmentLinkState;
  }): IJoinedRouteGraph;

  /**
   * Find the shortest route between two qualified portals at `state`,
   * evaluating only inter-space links touching the static component(s) of
   * `from` and `to` unless `includeGlobalRefusals` is `true`.
   */
  routeAt(props: {
    readonly from: string;
    readonly to: string;
    readonly state: IEnvironmentLinkState;
    readonly includeGlobalRefusals?: boolean;
  }): {
    readonly reachable: boolean;
    readonly portals: readonly string[];
    readonly connectors: readonly string[];
    readonly length: number;
    readonly edgesRead: number;
    readonly refusals: readonly IJoinedLinkRefusal[];
  };
}
