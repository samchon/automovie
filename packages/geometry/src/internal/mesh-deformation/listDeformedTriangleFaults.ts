import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { representableBinary64 } from "../binary64/representableBinary64";
import type { IDeformedTriangleFault } from "./IDeformedTriangleFault";
import { writeAreaVector } from "./writeAreaVector";

/**
 * Triangles of a deformed mesh that lost their area or their side.
 *
 * A straight output face is compared with the source face's normal carried
 * through the cofactor matrix of each of its three vertices. Each carried normal
 * counts alike, whatever the local stretch.
 */
export function listDeformedTriangleFaults(
  source: ArrayLike<number>,
  target: ArrayLike<number>,
  indices: ArrayLike<number>,
  cofactors: readonly (readonly number[])[],
): IDeformedTriangleFault[] {
  const before: Float64Array = new Float64Array(3);
  const after: Float64Array = new Float64Array(3);
  const faults: IDeformedTriangleFault[] = [];
  /** The fault of the triangle whose first corner stands there, or null. */
  function fault(corner: number): string | null {
    const triangle: number = corner / 3;
    const a: number = indices[corner]!;
    const b: number = indices[corner + 1]!;
    const c: number = indices[corner + 2]!;
    const represented: boolean =
      writeAreaVector(source, a, b, c, before) &&
      writeAreaVector(target, a, b, c, after);
    const beforeLength: number = hypotBinary64(
      before[0]!,
      before[1]!,
      before[2]!,
    );
    const afterLength: number = hypotBinary64(after[0]!, after[1]!, after[2]!);
    if (
      !represented ||
      beforeLength === 0 ||
      afterLength === 0 ||
      overflowsBinary64(beforeLength) ||
      overflowsBinary64(afterLength)
    )
      return `Mesh deformation triangle ${triangle} needs nonzero source and output area without overflow.`;
    const nx: number = before[0]! / beforeLength;
    const ny: number = before[1]! / beforeLength;
    const nz: number = before[2]! / beforeLength;
    let ex: number = 0;
    let ey: number = 0;
    let ez: number = 0;
    for (let offset: number = 0; offset < 3; ++offset) {
      const vertex: number = indices[corner + offset]!;
      const matrix: readonly number[] = cofactors[vertex]!;
      const carried: readonly number[] = [
        matrix[0]! * nx + matrix[1]! * ny + matrix[2]! * nz,
        matrix[3]! * nx + matrix[4]! * ny + matrix[5]! * nz,
        matrix[6]! * nx + matrix[7]! * ny + matrix[8]! * nz,
      ];
      // Finite components whose norm overflows still carry a direction, so the
      // largest one is divided out first. An overflowed one carries none.
      const scale: number = Math.max(...carried.map(Math.abs));
      if (scale === 0 || !carried.every(representableBinary64))
        return `Mesh deformation triangle ${triangle} cannot transport its source orientation through vertex ${vertex}.`;
      const tx: number = carried[0]! / scale;
      const ty: number = carried[1]! / scale;
      const tz: number = carried[2]! / scale;
      const length: number = hypotBinary64(tx, ty, tz);
      ex += tx / length;
      ey += ty / length;
      ez += tz / length;
    }
    const agreement: number =
      (after[0]! / afterLength) * ex +
      (after[1]! / afterLength) * ey +
      (after[2]! / afterLength) * ez;
    return agreement <= 0
      ? `Mesh deformation triangle ${triangle} opposes its transported surface orientation.`
      : null;
  }
  for (let corner: number = 0; corner < indices.length; corner += 3) {
    const reason: string | null = fault(corner);
    if (reason !== null) faults.push({ triangle: corner / 3, reason });
  }
  return faults;
}
