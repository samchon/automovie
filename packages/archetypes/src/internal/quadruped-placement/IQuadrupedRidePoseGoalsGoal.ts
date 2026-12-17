import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";

/*
 * The foot goals and prepared sampler exchanged by the ride pose solver.
 */
/** A terminal footprint and positive surface clearance above its local floor. */
export interface IQuadrupedRidePoseGoalsGoal {
  /**
   * Terminal endpoint's lateral coordinate in model space, metres. Defaults
   * to its attachment's sagittal plane.
   */
  x?: number;
  /** Terminal endpoint's forward coordinate in model space, metres. */
  z: number;
  /**
   * Model-space rotation of the terminal's neutral axis. Defaults to its
   * neutral model-space direction.
   */
  orientation?: IAutoMovieQuaternion;
  /** Optional local landing plane. Defaults to the nominal model floor. */
  surface?: AutoMovieArchetypeQuadrupedFooting.ISurface;
  /**
   * Exact terminal solid clearance normal to its support surface, nonnegative
   * metres.
   *
   * @minimum 0
   */
  lift: number;
  /** Relative carpus/hock fold beyond the neutral angle, degrees. */
  fold: number;
  /**
   * The share of a stance's load the hoof bears, 0 to 1
   * (`QuadrupedRootRange.IConstraint.load`); one, planted, when absent.
   *
   * @minimum 0
   * @maximum 1
   */
  load?: number;
}
