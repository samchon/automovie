
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlaceOverHead,
} from "@automovie/interface";

import type { IOverheadPath } from "./IOverheadPath";
import type { IOverheadStance } from "./IOverheadStance";
import type { IOverheadStanceChoice } from "./IOverheadStanceChoice";
import type { IOverheadStanceScope } from "./IOverheadStanceScope";

/**
 * What a neck-loop plan composes from.
 */
export interface IOverheadLeanScope {
  /**
   * The action's context.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlaceOverHead>;

  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The hand that holds the loop at entry.
   */
  side: AutoMovieHumanSide;

  /**
   * The hand that takes the loop's other handle.
   */
  other: AutoMovieHumanSide;

  /**
   * The dresser's chosen stance (`placeOverHeadStance`).
   */
  stance: IOverheadStance;

  /**
   * The context as a stance (`placeOverHeadStance`).
   */
  on: IOverheadStanceChoice["on"];

  /**
   * The phrase's clock.
   */
  clock: IAutoMovieMotionClock;

  /**
   * The left hand's place before and after.
   */
  leftOrigin: IAutoMovieMotionHumanArmTarget.IOrigin;

  /**
   * The right hand's place before and after.
   */
  rightOrigin: IAutoMovieMotionHumanArmTarget.IOrigin;

  /**
   * The loop's path.
   */
  path: IOverheadPath;

  /**
   * The holding hand's target (`IOverheadStanceScope.holding`).
   */
  holding: IOverheadStanceScope["holding"];

  /**
   * The other hand's target (`IOverheadStanceScope.grasping`).
   */
  grasping: IOverheadStanceScope["grasping"];
}
