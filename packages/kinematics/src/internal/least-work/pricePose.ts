import type { AutoMovieKinematicsPosePrice } from "../../services/AutoMovieKinematicsPosePrice";

/**
 * Operations of one round of a pose solve, a whole number.
 *
 * Each link costs a product of two attitudes and the change of a place and of an axis,
 * 400 in all with the rows of its derivatives. The rows times the freedoms are formed,
 * weighed and multiplied with themselves, the square matrix of the rows is taken apart,
 * and the answer goes back through both. The ranks divide the freedoms among them, so
 * their number is not counted.
 */
export function pricePose(
  { freedoms, rows, links }: AutoMovieKinematicsPosePrice.IProps,
): number {
  const written: number = freedoms * rows;
  return Math.ceil(
    400 * links +
      3 * written +
      (written * (rows + 1)) / 2 +
      (rows * rows * rows) / 6 +
      2 * rows * rows +
      2 * written,
  );
}
