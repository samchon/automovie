import type { AutoMovieGeometryFilmShading } from "../../render/AutoMovieGeometryFilmShading";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { sphericalBasis } from "./sphericalBasis";

/**
 * Emit solid-angle weighted harmonics in face and row order.
 *
 * Reflection and transposition preserve cell area and centre-ray length in
 * every orthonormal frame. Each corner contributes atan2(xy, √(1+x²+y²)).
 */
export function visitProbeDirections(
  size: number,
  frames: readonly AutoMovieGeometryFilmShading.IProbeFrame[],
  visit: (face: number, texel: number, basis: number[], slot: number) => void,
): Float64Array {
  const half: number = Math.ceil(size / 2);
  const stride: number = half + 1;
  const areas: Float64Array = new Float64Array(stride * stride);
  for (let j: number = 0; j <= half; ++j) {
    const y: number = (2 * j - size) / size;
    for (let i: number = 0; i <= j; ++i) {
      const x: number = (2 * i - size) / size;
      const angle: number = atan2Binary64(x * y, Math.sqrt(x * x + y * y + 1));
      areas[i * stride + j] = angle;
      areas[j * stride + i] = angle;
    }
  }

  // Row order releases the top-left corner of each cell and its transpose.
  const inverse: Float64Array = new Float64Array(half * half);
  const centres: Float64Array = new Float64Array(size);
  for (let i: number = 0; i < half; ++i) {
    const s: number = (2 * i + 1 - size) / size;
    centres[i] = s;
    if (i !== size - 1 - i) centres[size - 1 - i] = -s;
  }
  for (let j: number = 0; j < half; ++j) {
    const t: number = centres[j]!;
    for (let i: number = 0; i <= j; ++i) {
      const s: number = centres[i]!;
      const p: number = j * stride + i;
      const solid: number =
        areas[p]! - areas[p + stride]! - areas[p + 1]! + areas[p + stride + 1]!;
      areas[i * stride + j] = solid;
      areas[p] = solid;
      const reciprocal = 1 / Math.sqrt(1 + s * s + t * t);
      inverse[i * half + j] = reciprocal;
      inverse[j * half + i] = reciprocal;

    }
  }

  const basis: number[] = new Array<number>(9);
  for (let f: number = 0; f < frames.length; ++f) {
    const { forward, right, up } = frames[f]!;
    const { x: fx, y: fy, z: fz } = forward;
    const { x: rx, y: ry, z: rz } = right;
    const { x: ux, y: uy, z: uz } = up;
    for (let j: number = 0; j < size; ++j) {
      const row: number = Math.min(j, size - 1 - j);
      const t: number = centres[j]!;
      const tx: number = t * ux;
      const ty: number = t * uy;
      const tz: number = t * uz;
      for (let i: number = 0; i < size; ++i) {
        const column: number = Math.min(i, size - 1 - i);
        const slot: number = row * half + column;
        const scale: number = inverse[slot]!;
        const s: number = centres[i]!;
        sphericalBasis(
          (fx + s * rx + tx) * scale,
          (fy + s * ry + ty) * scale,
          (fz + s * rz + tz) * scale,
          basis,
        );
        const solid: number = areas[row * stride + column]!;
        for (let k: number = 0; k < 9; ++k) basis[k]! *= solid;
        visit(f, j * size + i, basis, slot);
      }
    }
  }
  return areas;
}
