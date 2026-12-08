import type {
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IFloorEntryStart } from "../../IFloorEntryStart";

/*
 * The `keys` of `lieDown.plan`, built from what that plan prepared.
 */

/**
 * What `lieDown.plan` prepared for its `keys`.
 */
export interface ILieDownKeysPrepared {
  /**
   * The `entered` `lieDown.plan` prepared.
   */
  entered: IFloorEntryStart["entered"];

  /**
   * The `stoodPose` `lieDown.plan` prepared.
   */
  stoodPose: IAutoMovieMotionHumanPosture;

  /**
   * The authored pose of each of the route's stages.
   */
  route: readonly IAutoMovieMotionHumanLieDown.IPose[];
}
