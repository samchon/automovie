import type { IAutoMovieMotionHumanFormation } from "./IAutoMovieMotionHumanFormation";
import type { IAutoMovieMotionHumanPerformer } from "./IAutoMovieMotionHumanPerformer";

/**
 * A performer who starts in a slot of a formation, facing the way it faces.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanStationedPerformer extends Omit<
  IAutoMovieMotionHumanPerformer,
  "at" | "yaw"
> {
  /** The formation and the slot, read at the first film second. */
  station: Pick<
    IAutoMovieMotionHumanFormation.IStation,
    "formation" | "slot"
  >;
}
