import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/** Repeated hops on one spring leg over level ground, toward +Z. */
export interface IAutoMovieMotionCourseHop {
  /** The spring-mass hop. */
  readonly type: "hop";

  /** The film second of the first touchdown; 0 when absent. */
  readonly start?: number;

  /**
   * Kilograms.
   *
   * @exclusiveMinimum 0
   */
  readonly mass: number;

  /**
   * Spring stiffness, newtons per metre.
   *
   * @exclusiveMinimum 0
   */
  readonly stiffness: number;

  /**
   * Rest length from the body point to the support, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly leg: number;

  /**
   * Rise above takeoff, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly apex: number;

  /** Horizontal distance per hop, metres; 0 to hop in place. */
  readonly distance: number;

  /**
   * Number of hops.
   *
   * @minimum 1
   * @maximum 9007199254740991
   * @type int64
   */
  readonly count: number;

  /** The first support point, world metres. */
  readonly origin: IAutoMovieVector3;
}
