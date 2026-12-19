import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IStandingWorkoutRow } from "../workout-planning/standing-workout/IStandingWorkoutRow";

/** A drill row: a standing workout row whose bearing feet are stated. */
export interface IDrillRow extends IStandingWorkoutRow {
  /** The feet that bear throughout, at their entry soles. */
  feet: readonly AutoMovieHumanSide[];

  /** The limb whose dominant side works the row when no side is stated. */
  working: NonNullable<IStandingWorkoutRow["working"]>;
}
