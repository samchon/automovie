import { eliminateDenseRows } from "../dense-linear-algebra/eliminateDenseRows";
import { preparePivotGate } from "../dense-linear-algebra/preparePivotGate";
import { solveDenseSystem } from "../dense-linear-algebra/solveDenseSystem";
import type { ILooseShape } from "./ILooseShape";

/**
 * The weights of the corners of a cell whose mean at rest is nearest to a place, or `null`
 * for a cell without an extent. A weight below 0 says that the place lies outside.
 */
export function weighLooseCell(
  { rest }: ILooseShape,
  corners: readonly number[],
  place: readonly number[],
): readonly number[] | null {
  const count: number = corners.length;
  const px: number = place[0]!;
  const py: number = place[1]!;
  const pz: number = place[2]!;

  if (count === 2) {
    const i0: number = 3 * corners[0]!;
    const i1: number = 3 * corners[1]!;
    const x0: number = rest[i0]!;
    const y0: number = rest[i0 + 1]!;
    const z0: number = rest[i0 + 2]!;
    const x1: number = rest[i1]!;
    const y1: number = rest[i1 + 1]!;
    const z1: number = rest[i1 + 2]!;
    const e1x: number = x1 - x0;
    const e1y: number = y1 - y0;
    const e1z: number = z1 - z0;
    const l1: number = Math.sqrt(e1x * e1x + e1y * e1y + e1z * e1z);
    if (l1 === 0) return null;
    if (px === x0 && py === y0 && pz === z0) return [1, 0];
    if (px === x1 && py === y1 && pz === z1) return [0, 1];
    const u1x: number = e1x / l1;
    const u1y: number = e1y / l1;
    const u1z: number = e1z / l1;
    const w1: number =
      (u1x * (px - x0) + u1y * (py - y0) + u1z * (pz - z0)) / l1;
    return [1 - w1, w1];
  }

  if (count === 3) {
    const i0: number = 3 * corners[0]!;
    const i1: number = 3 * corners[1]!;
    const i2: number = 3 * corners[2]!;
    const x0: number = rest[i0]!;
    const y0: number = rest[i0 + 1]!;
    const z0: number = rest[i0 + 2]!;
    const x1: number = rest[i1]!;
    const y1: number = rest[i1 + 1]!;
    const z1: number = rest[i1 + 2]!;
    const x2: number = rest[i2]!;
    const y2: number = rest[i2 + 1]!;
    const z2: number = rest[i2 + 2]!;
    const e1x: number = x1 - x0;
    const e1y: number = y1 - y0;
    const e1z: number = z1 - z0;
    const l1: number = Math.sqrt(e1x * e1x + e1y * e1y + e1z * e1z);
    if (l1 === 0) return null;
    const e2x: number = x2 - x0;
    const e2y: number = y2 - y0;
    const e2z: number = z2 - z0;
    const l2: number = Math.sqrt(e2x * e2x + e2y * e2y + e2z * e2z);
    if (l2 === 0) return null;
    const u1x: number = e1x / l1;
    const u1y: number = e1y / l1;
    const u1z: number = e1z / l1;
    const u2x: number = e2x / l2;
    const u2y: number = e2y / l2;
    const u2z: number = e2z / l2;
    // Unit-edge symmetric 2x2 Gram matrix: [[g00, g01], [g01, g11]].
    const g00: number = u1x * u1x + u1y * u1y + u1z * u1z;
    const g01: number = u1x * u2x + u1y * u2y + u1z * u2z;
    const g11: number = u2x * u2x + u2y * u2y + u2z * u2z;
    const stands = preparePivotGate(2);
    if (!stands(g00, 0)) return null;
    const f10: number = g01 / g00;
    const p11: number = g11 - f10 * g01;
    if (!stands(p11, Math.abs(f10 * g01))) return null;
    if (px === x0 && py === y0 && pz === z0) return [1, 0, 0];
    if (px === x1 && py === y1 && pz === z1) return [0, 1, 0];
    if (px === x2 && py === y2 && pz === z2) return [0, 0, 1];
    const wx: number = px - x0;
    const wy: number = py - y0;
    const wz: number = pz - z0;
    const b0: number = u1x * wx + u1y * wy + u1z * wz;
    const b1: number = u2x * wx + u2y * wy + u2z * wz;
    const s1: number = (b1 - f10 * b0) / p11;
    const s0: number = (b0 - g01 * s1) / g00;
    const w1: number = s0 / l1;
    const w2: number = s1 / l2;
    return [1 - (w1 + w2), w1, w2];
  }

  if (count === 4) {
    const i0: number = 3 * corners[0]!;
    const i1: number = 3 * corners[1]!;
    const i2: number = 3 * corners[2]!;
    const i3: number = 3 * corners[3]!;
    const x0: number = rest[i0]!;
    const y0: number = rest[i0 + 1]!;
    const z0: number = rest[i0 + 2]!;
    const x1: number = rest[i1]!;
    const y1: number = rest[i1 + 1]!;
    const z1: number = rest[i1 + 2]!;
    const x2: number = rest[i2]!;
    const y2: number = rest[i2 + 1]!;
    const z2: number = rest[i2 + 2]!;
    const x3: number = rest[i3]!;
    const y3: number = rest[i3 + 1]!;
    const z3: number = rest[i3 + 2]!;
    const e1x: number = x1 - x0;
    const e1y: number = y1 - y0;
    const e1z: number = z1 - z0;
    const l1: number = Math.sqrt(e1x * e1x + e1y * e1y + e1z * e1z);
    if (l1 === 0) return null;
    const e2x: number = x2 - x0;
    const e2y: number = y2 - y0;
    const e2z: number = z2 - z0;
    const l2: number = Math.sqrt(e2x * e2x + e2y * e2y + e2z * e2z);
    if (l2 === 0) return null;
    const e3x: number = x3 - x0;
    const e3y: number = y3 - y0;
    const e3z: number = z3 - z0;
    const l3: number = Math.sqrt(e3x * e3x + e3y * e3y + e3z * e3z);
    if (l3 === 0) return null;
    const u1x: number = e1x / l1;
    const u1y: number = e1y / l1;
    const u1z: number = e1z / l1;
    const u2x: number = e2x / l2;
    const u2y: number = e2y / l2;
    const u2z: number = e2z / l2;
    const u3x: number = e3x / l3;
    const u3y: number = e3y / l3;
    const u3z: number = e3z / l3;

    // 3x3 symmetric Gram matrix stored in 9 scalars, eliminated with partial pivoting matching eliminateDenseRows.
    let a00: number = u1x * u1x + u1y * u1y + u1z * u1z;
    let a01: number = u1x * u2x + u1y * u2y + u1z * u2z;
    let a02: number = u1x * u3x + u1y * u3y + u1z * u3z;
    let a10: number = a01;
    let a11: number = u2x * u2x + u2y * u2y + u2z * u2z;
    let a12: number = u2x * u3x + u2y * u3y + u2z * u3z;
    let a20: number = a02;
    let a21: number = a12;
    let a22: number = u3x * u3x + u3y * u3y + u3z * u3z;

    const stands = preparePivotGate(3);
    // Column 0 pivot (diagonals are ~1 >= |off-diagonals|, still check exact partial pivot).
    let r0: number = 0;
    let r1: number = 1;
    let r2: number = 2;
    if (Math.abs(a10) > Math.abs(a00) && Math.abs(a10) >= Math.abs(a20)) {
      let t = a00; a00 = a10; a10 = t;
      t = a01; a01 = a11; a11 = t;
      t = a02; a02 = a12; a12 = t;
      r0 = 1; r1 = 0;
    } else if (Math.abs(a20) > Math.abs(a00)) {
      let t = a00; a00 = a20; a20 = t;
      t = a01; a01 = a21; a21 = t;
      t = a02; a02 = a22; a22 = t;
      r0 = 2; r2 = 0;
    }
    if (!stands(a00, 0)) return null;
    a10 /= a00;
    a11 -= a10 * a01;
    a12 -= a10 * a02;
    a20 /= a00;
    a21 -= a20 * a01;
    a22 -= a20 * a02;

    // Column 1 pivot.
    if (Math.abs(a21) > Math.abs(a11)) {
      let t = a10; a10 = a20; a20 = t;
      t = a11; a11 = a21; a21 = t;
      t = a12; a12 = a22; a22 = t;
      const rt = r1; r1 = r2; r2 = rt;
    }
    if (!stands(a11, Math.abs(a10 * a01))) return null;
    a21 /= a11;
    a22 -= a21 * a12;

    // Column 2 pivot.
    if (!stands(a22, Math.abs(a20 * a02) + Math.abs(a21 * a12))) return null;

    if (px === x0 && py === y0 && pz === z0) return [1, 0, 0, 0];
    if (px === x1 && py === y1 && pz === z1) return [0, 1, 0, 0];
    if (px === x2 && py === y2 && pz === z2) return [0, 0, 1, 0];
    if (px === x3 && py === y3 && pz === z3) return [0, 0, 0, 1];

    const wx: number = px - x0;
    const wy: number = py - y0;
    const wz: number = pz - z0;
    const raw0: number = u1x * wx + u1y * wy + u1z * wz;
    const raw1: number = u2x * wx + u2y * wy + u2z * wz;
    const raw2: number = u3x * wx + u3y * wy + u3z * wz;
    const b0: number = r0 === 0 ? raw0 : r0 === 1 ? raw1 : raw2;
    const b1: number = (r1 === 0 ? raw0 : r1 === 1 ? raw1 : raw2) - a10 * b0;
    const b2: number =
      (r2 === 0 ? raw0 : r2 === 1 ? raw1 : raw2) - a20 * b0 - a21 * b1;
    const s2: number = b2 / a22;
    const s1: number = (b1 - a12 * s2) / a11;
    const s0: number = (b0 - a01 * s1 - a02 * s2) / a00;
    const w1: number = s0 / l1;
    const w2: number = s1 / l2;
    const w3: number = s2 / l3;
    return [1 - (w1 + w2 + w3), w1, w2, w3];
  }

  // Generic fallback for cells with > 4 corners.
  const at = (corner: number, axis: number): number => rest[3 * corners[corner]! +
    axis]!;
  const edges: readonly (readonly number[])[] = corners.slice(1).map(
    (_, edge) => [0, 1, 2].map((axis) => at(edge + 1, axis) - at(0, axis)),
  );
  const dot = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! +
    a[1]! * b[1]! +
    a[2]! * b[2]!;
  const lengths: readonly number[] = edges.map((edge) =>
    Math.sqrt(dot(edge, edge)),
  );
  if (lengths.includes(0)) return null;
  const units: readonly (readonly number[])[] = edges.map((edge, index) =>
    edge.map((one) => one / lengths[index]!),
  );
  const gram: number[][] = units.map((row) =>
    units.map((column) => dot(row, column)),
  );
  const corner: number = corners.findIndex((_, i) =>
    place[0] === at(i, 0) && place[1] === at(i, 1) && place[2] === at(i, 2));
  if (corner >= 0)
    return eliminateDenseRows(gram, gram.length)
      ? corners.map((_, i) => Number(i === corner))
      : null;
  const way: readonly number[] = place.map((one, axis) => one - at(0, axis));
  const shares: readonly number[] | null = solveDenseSystem(
    gram,
    units.map((unit) => dot(unit, way)),
  );
  if (!shares) return null;
  const weights: readonly number[] = shares.map(
    (share, index) => share / lengths[index]!,
  );
  return [1 - weights.reduce((sum, one) => sum + one, 0), ...weights];
}
