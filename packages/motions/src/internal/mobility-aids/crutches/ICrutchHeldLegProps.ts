import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { ICrutchHeldLegStairs } from "./ICrutchHeldLegStairs";

/**
 * The leg to hold and when.
 */
export interface ICrutchHeldLegProps {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The injured side.
   */
  side: AutoMovieHumanSide;

  /**
   * When the foot leaves the floor, action seconds.
   */
  lifted: number;

  /**
   * When the leg is held, action seconds.
   */
  held: number;

  /**
   * The held hip flexion, degrees.
   */
  hip: number;

  /**
   * The held knee flexion, degrees.
   */
  knee: number;

  /**
   * The law's posture before the leg is held, by action second.
   */
  read: (t: number) => IAutoMovieMotionHumanPosture;

  /**
   * The height of the level beneath the held foot at an action second, world
   * metres, where the law gives no flight; the held angles alone when neither
   * is given.
   */
  floor?: (t: number) => number;

  /**
   * The flight beneath the held foot, its treads and nosings.
   */
  stairs?: ICrutchHeldLegStairs;

  /**
   * The law's phase instants after the leg is held, action seconds: the
   * trajectory's further knots.
   */
  knots?: readonly number[];
}
