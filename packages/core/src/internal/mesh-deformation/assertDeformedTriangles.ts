import { AutoMovieGeometryMath } from "@automovie/geometry";
import { writeAreaVector } from "./writeAreaVector";

const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;

export function assertDeformedTriangles(
  source: readonly number[],
  target: readonly number[],
  indices: readonly number[],
  cofactors: readonly (readonly number[])[],
): void {
  const before: Float64Array = new Float64Array(3);
  const after: Float64Array = new Float64Array(3);
  for (let corner: number = 0; corner < indices.length; corner += 3) {
    const triangle: number = corner / 3;
    const a: number = indices[corner]!;
    const b: number = indices[corner + 1]!;
    const c: number = indices[corner + 2]!;
    const represented: boolean =
      writeAreaVector(source, a, b, c, before) &&
      writeAreaVector(target, a, b, c, after);
    const beforeLength: number = Math.hypot(before[0]!, before[1]!, before[2]!);
    const afterLength: number = Math.hypot(after[0]!, after[1]!, after[2]!);
    if (
      !represented ||
      beforeLength === 0 ||
      afterLength === 0 ||
      overflowsBinary64(beforeLength) ||
      overflowsBinary64(afterLength)
    )
      throw new Error(
        `Mesh deformation triangle ${triangle} needs nonzero source and output area without overflow.`,
      );
    const nx: number = before[0]! / beforeLength;
    const ny: number = before[1]! / beforeLength;
    const nz: number = before[2]! / beforeLength;
    let ex: number = 0;
    let ey: number = 0;
    let ez: number = 0;
    for (let offset: number = 0; offset < 3; ++offset) {
      const vertex: number = indices[corner + offset]!;
      const matrix: readonly number[] = cofactors[vertex]!;
      let tx: number = matrix[0]! * nx + matrix[1]! * ny + matrix[2]! * nz;
      let ty: number = matrix[3]! * nx + matrix[4]! * ny + matrix[5]! * nz;
      let tz: number = matrix[6]! * nx + matrix[7]! * ny + matrix[8]! * nz;
      let length: number = Math.hypot(tx, ty, tz);
      // Detects overflow of this code's own transported norm, not an invalid
      // input, and selects the rescaled direction.
      if (length === Infinity) {
        // Finite components whose norm overflows still carry a direction;
        // dividing by the largest one keeps that corner's equal weight.
        const scale: number = Math.max(
          Math.abs(tx),
          Math.abs(ty),
          Math.abs(tz),
        );
        // Detects an overflowed component, which carries no direction.
        if (scale === Infinity)
          throw new Error(
            `Mesh deformation triangle ${triangle} cannot transport its source orientation through vertex ${vertex}.`,
          );
        tx /= scale;
        ty /= scale;
        tz /= scale;
        length = Math.hypot(tx, ty, tz);
      }
      if (length <= 0)
        throw new Error(
          `Mesh deformation triangle ${triangle} cannot transport its source orientation through vertex ${vertex}.`,
        );
      ex += tx / length;
      ey += ty / length;
      ez += tz / length;
    }
    const agreement: number =
      (after[0]! / afterLength) * ex +
      (after[1]! / afterLength) * ey +
      (after[2]! / afterLength) * ez;
    if (agreement <= 0)
      throw new Error(
        `Mesh deformation triangle ${triangle} opposes its transported surface orientation.`,
      );
  }
}
