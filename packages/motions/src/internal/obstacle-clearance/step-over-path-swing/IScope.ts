import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootRotation } from "../../foot-support/prepareHumanFootRotation";
import type { IPlan as IStepOverPathPlan } from "../../foot-support/step-over-path/IPlan";
import type { IHumanFramePrepared } from "../../stair-contact/IHumanFramePrepared";
import type { IObstacle as IHumanObstacleObstacle } from "../human-obstacle/IObstacle";

/**
 * What a crossing lays its swings from.
 */
export interface IScope {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The obstacle.
   */
  obstacle: IHumanObstacleObstacle;

  /**
   * The feet's middle on the floor.
   */
  origin: IAutoMovieVector3;

  /**
   * The crossing's frame.
   */
  framed: IHumanFramePrepared;

  /**
   * The obstacle's near side along the heading, metres.
   */
  near: number;

  /**
   * The obstacle's far side along the heading, metres.
   */
  far: number;

  /**
   * The landing surface's height, metres.
   */
  ground: number;

  /**
   * The leading foot.
   */
  lead: AutoMovieHumanSide;

  /**
   * The trailing foot.
   */
  trail: AutoMovieHumanSide;

  /**
   * The starting ankles.
   */
  feet: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /**
   * The ending ankles.
   */
  end: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /**
   * A foot's heading.
   * Parameter side: The foot.
   * Returns: The heading, degrees.
   */
  heading: (side: AutoMovieHumanSide) => number;

  /**
   * Each foot's pitched rotation (`prepareHumanFootRotation`).
   */
  pitched: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanFootRotation>
  >;

  /**
   * Each foot flat (`stepOverPath.IPlan.flat`).
   */
  flat: IStepOverPathPlan["flat"];
}
