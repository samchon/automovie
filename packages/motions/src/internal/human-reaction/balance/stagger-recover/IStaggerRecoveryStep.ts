import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

/*
 * A stagger's recovery from a push (`stagger`): the steps the capture-point
 * rule places over Hof's pendulum (`StaggerPendulum`, `staggerStep`), the order
 * of the feet searched for the fewest steps, then the closing step and the
 * settling (`staggerClose`), each admitted by the legs (`staggerAdmission`).
 */
/**
 * One recovery step.
 */
export interface IStaggerRecoveryStep {
  /**
   * The stepping foot.
   */
  side: AutoMovieHumanSide;

  /**
   * Where it stood before the step.
   */
  from: IAutoMovieMotionHumanFoot.IPlacement;

  /**
   * Where it lands.
   */
  to: IAutoMovieMotionHumanFoot.IPlacement;

  /**
   * The swing's start, seconds since the action's start.
   */
  start: number;

  /**
   * The landing, seconds since the action's start.
   */
  land: number;
}
