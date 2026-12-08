import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IFloorEntryStart } from "../IFloorEntryStart";

/**
 * What `lieDown.plan` prepared for a stage's posed reader.
 */
export interface ILieDownPosedAtPrepared {
  /**
   * The `standing` `lieDown.plan` prepared.
   */
  standing: IFloorEntryStart["standing"];

  /**
   * The stage's first key.
   */
  from: IAutoMovieMotionHumanLieDown.IPose;

  /**
   * The stage's next key.
   */
  to: IAutoMovieMotionHumanLieDown.IPose;

  /**
   * The side the stage rolls to: the last stage of a lateral lie's.
   */
  rollSide: AutoMovieHumanSide | undefined;

  /**
   * The stage's joint blend.
   */
  blend: (weight: number) => IAutoMovieMotionHumanPosture["joints"];
}
