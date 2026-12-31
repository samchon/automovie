import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** One separately declared space occurrence participating in a joined route graph (#8813). */
export interface IEnvironmentSpaceGraph {
  /** Unique occurrence identifier qualifying all portals of this space instance. */
  readonly occurrenceId: string;
  /** Route graph local to this space occurrence. */
  readonly graph: IAutoMovieEnvironmentRouteGraph;
  /** Optional world frame of this occurrence at the asked instant. */
  readonly frame?: IAutoMovieRigidTransform;
}
