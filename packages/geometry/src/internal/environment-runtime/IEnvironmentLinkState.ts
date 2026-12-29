import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Instantaneous port frames and control values sampled at one instant (#8813). */
export interface IEnvironmentLinkState {
  /** Return the world-space frame of one occurrence portal or moving part port at this instant. */
  readonly portFrame: (
    occurrenceId: string,
    portalId: string,
  ) => IAutoMovieRigidTransform | undefined;
  /** Return the current scalar value of a named control at this instant. */
  readonly controlValue?: (name: string) => number | undefined;
}
