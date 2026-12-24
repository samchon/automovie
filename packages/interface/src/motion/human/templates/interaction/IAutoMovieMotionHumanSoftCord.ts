import type { IAutoMovieSoftCollider } from "../../../../soft/IAutoMovieSoftCollider";
import type { IAutoMovieSoftSolver } from "../../../../soft/IAutoMovieSoftSolver";

/**
 * A cord hung between the two ends of a span that another prop's model
 * declares, such as a bowstring or a bag's strap.
 *
 * It has the span's radius and rest length, hangs slack under gravity from the
 * span's ends and follows them. No point of it runs farther from an end, or
 * from a hand that grips it, than the cord's length between them.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanSoftCord {
  /** The variant. */
  readonly type: "cord";

  /** The prop whose model declares the span. */
  readonly owner: string;

  /** The span's id on that model, one with a rest length. */
  readonly span: string;

  /**
   * Links along the cord.
   *
   * @minimum 2
   * @multipleOf 1
   */
  readonly links: number;

  /**
   * Total mass, kilograms, shared evenly along the cord.
   *
   * @exclusiveMinimum 0
   */
  readonly mass: number;

  /** Fixed-step integration, constraint response and budget. */
  readonly solver: IAutoMovieSoftSolver;

  /**
   * Coulomb friction coefficient of its contacts.
   *
   * @minimum 0
   */
  readonly friction: number;

  /** Whether the cord collides with itself; it does not when absent. */
  readonly selfCollision?: boolean;

  /** Boundaries it may not pass; none for a cord that hangs free. */
  readonly colliders?: readonly IAutoMovieSoftCollider[];
}
