import { AutoMovieGeometryQuadraticProgramOperations } from "@automovie/geometry";
const addCompensatedProduct = AutoMovieGeometryQuadraticProgramOperations.addCompensatedProduct;

/*
 * Accumulate a signed dot; only original residuals also demand the absolute
 * denominator.
 */
export function rowDot(
  scratch: Float64Array,
  row: readonly number[],
  values: readonly number[],
  constant: number,
  magnitude: boolean = true,
): void {
  scratch.fill(0);
  scratch[0] = constant;
  if (magnitude) scratch[2] = Math.abs(constant);
  for (let column: number = 0; column < row.length; ++column) {
    addCompensatedProduct(scratch, 0, row[column]!, values[column]!);
    if (magnitude)
      addCompensatedProduct(
        scratch,
        1,
        Math.abs(row[column]!),
        Math.abs(values[column]!),
      );
  }
}
