import type { IAutoMovieCompiledModel } from "../../../../model/IAutoMovieCompiledModel";
import type { IAutoMovieSoftAnchor } from "../../../../soft/IAutoMovieSoftAnchor";
import type { IAutoMovieSoftCollider } from "../../../../soft/IAutoMovieSoftCollider";
import type { IAutoMovieSoftSolver } from "../../../../soft/IAutoMovieSoftSolver";

/**
 * A cloth panel or a cord of a model's own size and material, laid where its
 * prop stands.
 *
 * A panel's model has the dimensions `width`, `length`, `thickness` and
 * `arealMass` and a part `panel`. A cord's model has `length`, `diameter` and
 * `linearMass` and runs between its sites `firstEnd` and `secondEnd`. The
 * particles share the mass by the span each one carries.
 *
 * One prop lays one panel. A pair of curtains is the rod with its rings as one
 * rigid prop and a panel prop for each side, whose anchors bind to the rings'
 * sites.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanSoftTextile {
  /** The variant. */
  readonly type: "textile";

  /** The model the textile is laid from. */
  readonly model: Pick<
    IAutoMovieCompiledModel,
    "affordances" | "dimensions" | "parts"
  >;

  /**
   * Particles across a panel's width, or 1 for a cord.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly columns: number;

  /**
   * Particles along the panel's length or the cord, including its ends.
   *
   * @minimum 2
   * @multipleOf 1
   */
  readonly rows: number;

  /** Fixed-step integration, constraint response and budget. */
  readonly solver: IAutoMovieSoftSolver;

  /**
   * Coulomb coefficient for contact with the boundaries and itself.
   *
   * @minimum 0
   */
  readonly friction: number;

  /** Places where the textile is held; none when absent. */
  readonly anchors?: readonly IAutoMovieSoftAnchor[];

  /** World or performer-bound boundaries; none when absent. */
  readonly colliders?: readonly IAutoMovieSoftCollider[];

  /**
   * The prop of the same model a flag is sewn to along its hoist, the panel's
   * edge at the staff; none for a loose textile.
   */
  readonly staff?: string;
}
