import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";

/**
 * A hard-chine hull planing straight ahead at one speed.
 *
 * @todo Waits for the engine to move a root along a path, ballistically or
 *   under declared forces. Then that source of a root path replaces this
 *   course.
 */
export interface IAutoMovieMotionCoursePlaning {
  /** Planing. */
  readonly type: "planing";

  /** The still frame it starts from, +Z ahead; the world when absent. */
  readonly placement?: IAutoMovieRigidTransform;

  /**
   * Kilograms.
   *
   * @exclusiveMinimum 0
   */
  readonly mass: number;

  /**
   * Chine beam, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly beam: number;

  /**
   * The bottom's rise from keel to chine, degrees.
   *
   * @minimum 0
   * @maximum 60
   */
  readonly deadrise: number;

  /** Static keel immersion at the longitudinal centre of mass, metres. */
  readonly draft: number;

  /**
   * Centre of mass ahead of the transom, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly centre: number;

  /**
   * Metres per second.
   *
   * @exclusiveMinimum 0
   */
  readonly speed: number;

  /** Water density, kilograms per cubic metre; fresh when absent. */
  readonly density?: number;
}
