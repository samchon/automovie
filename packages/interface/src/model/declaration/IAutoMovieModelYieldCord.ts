import type { IAutoMovieModelLine } from "./IAutoMovieModelLine";

/**
 * A long thin limp part, such as a rope in the hand, a whip's lash, a necklace or a
 * hose with a nozzle at its end. A line that hangs between two places of the model is an
 * `IAutoMovieModelLine` instead.
 *
 * It stands on a `strut`, a `path` or a `torus`. The centreline of that shape is its
 * course at rest and gives its length, the section of the shape its thickness, and the
 * mass of the part its weight. A `path` that is `closed` and a `torus` of a whole turn
 * without `winds` are loops.
 *
 * On a `path` with a `section` the cord is flat, such as a strap or a ribbon. The `bend`
 * of its `matter` then holds over its flat side. Within that side it is stiffer by the
 * square of the width over the thickness, as a solid rectangle is.
 *
 * A site on the part that `held` does not name moves with the cord.
 */
export interface IAutoMovieModelYieldCord {
  /** The variant's tag. */
  readonly type: "cord";

  /** What was measured of its whole cross section. */
  readonly matter: IAutoMovieModelLine.IMatter;

  /**
   * Ids of the declaration's sites where the cord is fast to the rigid rest. An end
   * without one is free. With none at all the cord lies loose, as a rope that is the
   * whole model does.
   */
  readonly held: readonly string[];

  /**
   * Ids of other parts that lie on the cord. Each follows the place of the cord that is
   * nearest to it at rest, such as a pendant, a bead or a nozzle. One with a solid weighs
   * and touches there. Absent, none.
   */
  readonly carries?: readonly string[];

  /**
   * How it is drawn where it ends, also where it was cut: cut off square, or half a ball.
   * Absent, `flat`.
   */
  readonly ends?: "flat" | "round";

  /**
   * Greatest distance in metres by which its pieces may leave the curve in which it
   * hangs. A smaller one makes more pieces. Absent, the pieces follow from its
   * stiffness, and a warning tells how far they can miss.
   *
   * @exclusiveMinimum 0
   */
  readonly deviation?: number;
}
