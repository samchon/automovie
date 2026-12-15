import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanLimbFitPolicy } from "./HumanLimbFitPolicy";
import type { IHumanLimbTrials } from "./IHumanLimbTrials";

/**
 * One limb fit's inputs (`prepareSolveHumanLimbFit`).
 */
export interface ISolveHumanLimbFitProps {
  /**
   * The performer's body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The pose before the fit.
   */
  pose: IAutoMoviePose;

  /**
   * The limb.
   */
  limb: AutoMovieHumanLimb;

  /**
   * Its goal, attached or not.
   */
  goal: IAutoMovieHumanLimbGoal;

  /**
   * The arms already placed.
   */
  placed: readonly AutoMovieHumanSide[];

  /**
   * Where the other arm's wrist will be, while it is still to be fitted.
   */
  rival?: IAutoMovieVector3 | undefined;

  /**
   * A nearby fit of the same limb to continue; absent, the fit is solved cold.
   */
  near?: IAutoMovieSwivelNear | undefined;

  /**
   * How the fit solves.
   */
  policy: HumanLimbFitPolicy;

  /**
   * The frame the fit solves in: the world frame the pose is given in, or the
   * root-position frame (`HumanLimbFitFrame`).
   */
  frame: "world" | "root";

  /**
   * Whether the caller already admitted the whole pose; this fit admits it when
   * absent.
   */
  admitted?: boolean;

  /**
   * A nearby target's seed of the limb that starts a swept fit's bounded search.
   * It never changes the answer.
   */
  incumbent?: IAutoMovieSwivelSeed | undefined;

  /** Source geometry for alternatives within this one world-space fit. */
  trials?: IHumanLimbTrials | undefined;
}
