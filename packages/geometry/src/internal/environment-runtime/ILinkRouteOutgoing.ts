import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRouteManner,
} from "@automovie/interface";

/** Arcs in declaration order and by first required non-floor support. */
export interface ILinkRouteOutgoing {
  readonly all: IAutoMovieEnvironmentRouteGraph.ILink[];
  readonly bySupport: Map<IAutoMovieRouteManner.Support, IAutoMovieEnvironmentRouteGraph.ILink[]>;
}
