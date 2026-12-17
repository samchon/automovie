import type { IAutoMovieMotionHumanFormation } from "./IAutoMovieMotionHumanFormation";
import type { IAutoMovieMotionHumanPerformer } from "./IAutoMovieMotionHumanPerformer";

/** A performer who starts in a slot of a formation, facing the way it faces. */
export interface IAutoMovieMotionHumanStationedPerformer
  extends Omit<IAutoMovieMotionHumanPerformer, "at" | "yaw"> {
  /** The formation and the slot, read at the first film second. */
  station: Pick<
    IAutoMovieMotionHumanFormation.IStation,
    "formation" | "slot"
  >;
}
