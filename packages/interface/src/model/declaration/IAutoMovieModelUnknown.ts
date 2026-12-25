/**
 * A measure that the model finds by itself, so that its `equations` hold: the height
 * of a hip over a leg that ends on the floor, the angle at which a folding ladder
 * opens, or one factor for the lengths of a limb.
 *
 * Anchors read it by its id in `moves`. Where several values hold the equations, the
 * one nearest to `start` is taken, and a warning names the others of a measure that is
 * found alone. A measure that no equation decides stays nearest to its start, and a
 * warning names it.
 */
export interface IAutoMovieModelUnknown {
  /** Id among the unknown measures of the model. */
  id: string;

  /** Least value: metres, degrees or a plain factor, as the moves that read it say. */
  min: number;

  /** Greatest value, no less than the least. */
  max: number;

  /** The value expected, within the range. Its middle when absent. */
  start?: number;
}
