import { addCompensatedProduct } from "../addCompensatedProduct";
import type { QuadraticData } from "./QuadraticData";

/** Write P*x and optionally accumulate its negated edges into the residual. */
export function multiplyHessian(
  data: QuadraticData,
  x: Float64Array,
  product: Float64Array = new Float64Array(x.length),
  gradient?: Float64Array,
): Float64Array {
  for (let column: number = 0; column < x.length; column++)
    product[column] = x[column]! * data.p[column]!;
  // The ordinary product starts with diagonals. The compensated residual
  // already holds -A'z and takes its diagonal terms after the edges.
  for (const { row, column, value } of data.edges ?? []) {
    const xColumn: number = x[column]!;
    const xRow: number = x[row]!;
    product[row] += value * xColumn;
    product[column] += value * xRow;
    if (gradient !== undefined) {
      addCompensatedProduct(gradient, row, -value, xColumn);
      addCompensatedProduct(gradient, column, -value, xRow);
    }
  }
  return product;
}
