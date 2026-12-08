import {
  IAutoMovieVector3,
  type IAutoMovieSubjectBox,
} from "@automovie/interface";

/**
 * Prepare the bounds of a local box after carrying all eight corners through a
 * column-major affine matrix. Negative axis scales retain ordered bounds; the
 * matrix's final row is ignored, and NaN coordinates propagate into the
 * result.
 *
 * @param box Local box in the matrix's source frame.
 * @returns A reader of a new axis-aligned world box by the matrix's sixteen
 *   column-major entries, as stored by Matrix4.
 */
export function prepareTransformedBoxBounds(
  box: IAutoMovieSubjectBox,
): (matrix: readonly number[]) => IAutoMovieSubjectBox {
  const corners: IAutoMovieVector3[] = [box.min.x, box.max.x].flatMap(
    (x: number): IAutoMovieVector3[] =>
      [box.min.y, box.max.y].flatMap((y: number): IAutoMovieVector3[] =>
        [box.min.z, box.max.z].map(
          (z: number): IAutoMovieVector3 => ({ x, y, z }),
        ),
      ),
  );
  return (matrix: readonly number[]): IAutoMovieSubjectBox => {
    const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
    const max: IAutoMovieVector3 = {
      x: -Infinity,
      y: -Infinity,
      z: -Infinity,
    };
    for (const { x, y, z } of corners) {
      const wx: number =
        matrix[0]! * x + matrix[4]! * y + matrix[8]! * z + matrix[12]!;
      const wy: number =
        matrix[1]! * x + matrix[5]! * y + matrix[9]! * z + matrix[13]!;
      const wz: number =
        matrix[2]! * x + matrix[6]! * y + matrix[10]! * z + matrix[14]!;
      min.x = Math.min(min.x, wx);
      min.y = Math.min(min.y, wy);
      min.z = Math.min(min.z, wz);
      max.x = Math.max(max.x, wx);
      max.y = Math.max(max.y, wy);
      max.z = Math.max(max.z, wz);
    }
    return { min, max };
  };
}
