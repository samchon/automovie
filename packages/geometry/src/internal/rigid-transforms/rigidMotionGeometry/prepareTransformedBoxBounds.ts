import type { IAutoMovieSubjectBox } from "@automovie/interface";

/**
 * Prepare the bounds of a local box carried through a column-major affine
 * matrix. Negative axis scales retain ordered bounds; the matrix's final row is
 * ignored, and NaN coordinates propagate into the result.
 *
 * Each world coordinate adds one term per local axis, so its least value adds
 * the least of each term: 18 products bound all eight corners. Rounded addition
 * keeps order, so the bounds of a finite box equal those of its rounded
 * corners.
 *
 * @param box Local box in the matrix's source frame, read once here.
 * @returns A reader of a new axis-aligned world box by the matrix's sixteen
 *   column-major entries, as stored by Matrix4.
 */
export function prepareTransformedBoxBounds(
  box: IAutoMovieSubjectBox,
): (matrix: readonly number[]) => IAutoMovieSubjectBox {
  const { x: x0, y: y0, z: z0 } = box.min;
  const { x: x1, y: y1, z: z1 } = box.max;
  return (matrix: readonly number[]): IAutoMovieSubjectBox => {
    const result: IAutoMovieSubjectBox = {
      min: { x: 0, y: 0, z: 0 },
      max: { x: 0, y: 0, z: 0 },
    };
    for (let row: number = 0; row < 3; ++row) {
      const axis: "x" | "y" | "z" = AXES[row]!;
      const xa: number = matrix[row]! * x0;
      const xb: number = matrix[row]! * x1;
      const ya: number = matrix[4 + row]! * y0;
      const yb: number = matrix[4 + row]! * y1;
      const za: number = matrix[8 + row]! * z0;
      const zb: number = matrix[8 + row]! * z1;
      const shift: number = matrix[12 + row]!;
      result.min[axis] =
        Math.min(xa, xb) + Math.min(ya, yb) + Math.min(za, zb) + shift;
      result.max[axis] =
        Math.max(xa, xb) + Math.max(ya, yb) + Math.max(za, zb) + shift;
    }
    return result;
  };
}

const AXES: readonly ["x", "y", "z"] = ["x", "y", "z"];
