import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * Swimming by pulsed jets from a closing bell or mantle, +Z ahead.
 *
 * @todo Waits for the engine to move a root along a path, ballistically or
 *   under declared forces. Then that source of a root path replaces this
 *   course.
 */
export interface IAutoMovieMotionCourseJet {
  /** The pulsed jet. */
  readonly type: "jet";

  /**
   * The bell's radius at rest, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /**
   * The bell's depth, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly depth: number;

  /**
   * Seconds a pulse takes.
   *
   * @exclusiveMinimum 0
   */
  readonly period: number;

  /**
   * The share of a pulse spent contracting.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  readonly contraction: number;

  /**
   * The share of a pulse spent refilling.
   *
   * @exclusiveMinimum 0
   */
  readonly refill: number;

  /**
   * The share of the bell's radius closed at full contraction.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly closing: number;

  /**
   * The jet opening's radius at rest, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly opening: number;

  /**
   * The body's drag factor, per metre.
   *
   * @exclusiveMinimum 0
   */
  readonly drag: number;

  /**
   * The body's mass with the water it carries, kilograms.
   *
   * @exclusiveMinimum 0
   */
  readonly mass: number;

  /** The film second the first contraction begins. */
  readonly start: number;

  /**
   * Pulses in the run.
   *
   * @minimum 1
   */
  readonly count: number;

  /** Where it starts, world metres. */
  readonly origin: IAutoMovieVector3;

  /** The direction of the initial thrust, any nonzero length. */
  readonly direction: IAutoMovieVector3;

  /** Water density, kilograms per cubic metre; fresh when absent. */
  readonly density?: number;

  /**
   * The later pulse whose thrust reverses, from 1 to `count - 1`. Absent for
   * a fixed nozzle.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly reverseAt?: number;
}
