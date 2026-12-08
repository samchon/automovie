import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IKneelKey } from "./IKneelKey";
import type { IKneelKeys } from "./IKneelKeys";
import type { IKneelPhase } from "./IKneelPhase";
import type { prepareKneelClock } from "./prepareKneelClock";
import type { prepareKneelPhases } from "./prepareKneelPhases";

/*
 * What a kneel's body writer reads and what it is.
 */
/**
 * What a kneel plan writes its body from.
 */
export interface IKneelWriteScope {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The standing posture.
   */
  standing: IAutoMovieMotionHumanPosture;

  /**
   * The standing heading, degrees.
   */
  yaw: number;

  /**
   * The key states.
   */
  keys: IKneelKey[];

  /**
   * The phases between the keys, the ones the clock names.
   */
  phases: IKneelPhase[];

  /**
   * The solved keys.
   */
  solved: IKneelKeys;

  /**
   * The kneeling hips' distance along the heading, metres.
   */
  kneeling: number;

  /**
   * The kneeling hips' offset aside, metres.
   */
  aside: IAutoMovieVector3;

  /**
   * The leg's length, metres.
   */
  length: number;

  /**
   * Each phase's feet and root line (`prepareKneelPhases`).
   */
  geometry: ReturnType<typeof prepareKneelPhases>;

  /**
   * The phase at a second (`prepareKneelClock`).
   */
  at: ReturnType<typeof prepareKneelClock<IKneelPhase>>;

  /**
   * The balance weight at a travel time.
   * Parameter t: Travel seconds.
   * Returns: The weight.
   */
  weightAt: (t: number) => number;

  /**
   * The stepping leg's extension share (`kneel.REACH`).
   */
  REACH: number;

  /**
   * The lifted foot's turn's ease, seconds.
   */
  EASE: number;
}
