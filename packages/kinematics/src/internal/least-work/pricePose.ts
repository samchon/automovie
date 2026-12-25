import type { AutoMovieKinematicsPosePrice } from "../../services/AutoMovieKinematicsPosePrice";

/**
 * Operations of one round of a pose solve, a whole number.
 *
 * Each link costs a product of two attitudes and the change of a place and of an axis,
 * 400 in all with the rows of its derivatives. The rows times the freedoms are formed,
 * weighed and multiplied with themselves, the square matrix of the rows is taken apart,
 * and the answer goes back through both. The ranks divide the freedoms among them, so
 * their number is not counted.
 *
 * @reference [R. Featherstone, Rigid Body Dynamics Algorithms (Springer, 2008), Ch. 4 & 5](https://doi.org/10.1007/978-1-4899-7560-7): `O(links)` forward kinematics and geometric Jacobian assembly (~400 flops per link for quaternion composition, frame transform, and derivative columns).
 * @reference [G. H. Golub and C. F. Van Loan, Matrix Computations (Johns Hopkins University Press, 4th ed., 2013), Ch. 4.2]: normal-equation formation `n m (m + 1) / 2`, symmetric Cholesky/LDL factorization `m³ / 6` (counted in multiply-add pairs), and `2 m²` triangular solves.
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
