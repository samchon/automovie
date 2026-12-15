import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanEnvironmentRecovery } from "./IAutoMovieMotionHumanEnvironmentRecovery";

/** A swinging toe stopped by a fixed shaped obstruction. */
export interface IAutoMovieMotionHumanEnvironmentRecoveryTrip {
  /** Discriminant: an obstructed swing. */
  kind: "trip";

  /** Subject of the fixed prop whose shapes obstruct the toe. */
  obstacle: string;

  /** The swinging foot that is obstructed. */
  foot: AutoMovieHumanSide;

  /** The resolution; `auto` when absent. */
  outcome?: IAutoMovieMotionHumanEnvironmentRecovery.Outcome;

  /** The bar of the `rail` outcome; required by it and refused otherwise. */
  rail?: IAutoMovieMotionHumanEnvironmentRecovery.IRail;
}
