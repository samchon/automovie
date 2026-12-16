import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanEnvironmentRecovery } from "./IAutoMovieMotionHumanEnvironmentRecovery";

/** A bearing foot losing grip on its current support. */
export interface IAutoMovieMotionHumanEnvironmentRecoverySlip {
  /** Discriminant: a slipping stance foot. */
  kind: "slip";

  /** The bearing foot that slips. */
  foot: AutoMovieHumanSide;

  /**
   * Static friction coefficient of the staged surface, dimensionless and
   * non-negative.
   *
   * @minimum 0
   */
  coefficient: number;

  /** Subject of the prop the foot bears on; the floor when absent. */
  support?: string;

  /** The resolution; `auto` when absent. */
  outcome?: IAutoMovieMotionHumanEnvironmentRecovery.Outcome;

  /** The bar of the `rail` outcome; required by it and refused otherwise. */
  rail?: IAutoMovieMotionHumanEnvironmentRecovery.IRail;
}
