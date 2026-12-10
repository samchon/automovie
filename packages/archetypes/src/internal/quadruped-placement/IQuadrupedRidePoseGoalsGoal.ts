import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";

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
  /**
   * The terminal trails its third bar at its neutral angle to it, so it
   * turns as the carpus or hock folds, in place of an orientation: a
   * swinging hoof whose direction no foothold gives. Only a sagittal goal on
   * the nominal floor trails; absent, the terminal keeps `orientation`.
   */
  trailing?: true;
  /** Optional local landing plane. Defaults to the nominal model floor. */
  surface?: AutoMovieArchetypeQuadrupedFooting.ISurface;
  /**
   * Exact terminal solid clearance normal to its support surface, nonnegative
   * metres.
   */
  lift: number;
  /** Relative carpus/hock fold beyond the neutral angle, degrees. */
  fold: number;
  /**
   * The share of a stance's load the hoof bears, 0 to 1
   * (`QuadrupedRootRange.IConstraint.load`); one, planted, when absent.
   */
  load?: number;
}
