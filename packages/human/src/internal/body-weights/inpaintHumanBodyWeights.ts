import { AutoMovieEngineSparseQuadratic } from "@automovie/engine";
import type { AutoMovieSkinJoint, IAutoMovieHumanSkinWeightBinding } from "@automovie/interface";

import { swapSkinJointSide } from "../skin-rig/swapSkinJointSide";
import { truncateAndNormalizeWeights } from "../skin-rig/truncateAndNormalizeWeights";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";

/**
 * Fill untrusted skin rows with the fixed-boundary minimizer of section 3.2,
 * equations 1 to 6, Abdrashitov et al. 2023, doi:10.1145/3610543.3626180.
 *
 * With positive cotangent stiffness K = -L, Q = K + K M^-1 K. Only the
 * missing vertices' columns of Q are needed. Their two-ring support needs
 * stiffness rows and mixed Voronoi areas only on the missing set and its
 * immediate neighbours. Seam copies share one unknown. The sparse quadratic
 * owner reuses the pattern and factor for all nonzero boundary columns.
 */
export function inpaintHumanBodyWeights(
  input: IHumanBodyWeightBinding,
  missing: readonly number[],
): void {
  const n: number = missing.length;
  if (n === 0) return;
  const { positions, indices, coincident, weights, boneIndices, palette, paletteIndex } = input;
  const unknown: Map<number, number> = new Map();
  const stiffness: Map<number, Map<number, number>> = new Map();
  const mass: Float64Array = new Float64Array(coincident.length);
  for (const [i, v] of missing.entries()) {
    unknown.set(v, i);
    stiffness.set(v, new Map());
  }
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = coincident[indices[t]!]!;
    const b: number = coincident[indices[t + 1]!]!;
    const c: number = coincident[indices[t + 2]!]!;
    if (!unknown.has(a) && !unknown.has(b) && !unknown.has(c)) continue;
    if (!stiffness.has(a)) stiffness.set(a, new Map());
    if (!stiffness.has(b)) stiffness.set(b, new Map());
    if (!stiffness.has(c)) stiffness.set(c, new Map());
  }
  // Meyer et al. 2003, Discrete Differential-Geometry Operators, sections
  // 3.3 and 3.4. The obtuse corner receives half the area, the others a quarter.
  function corner(
    a: number, b: number, c: number,
    ab: number, ac: number,
    dotA: number, dotB: number, dotC: number,
    area2: number,
  ): void {
    const row: Map<number, number> | undefined = stiffness.get(a);
    if (row === undefined) return;
    const wb: number = dotC / (2 * area2);
    const wc: number = dotB / (2 * area2);
    row.set(a, (row.get(a) ?? 0) + wb + wc);
    row.set(b, (row.get(b) ?? 0) - wb);
    row.set(c, (row.get(c) ?? 0) - wc);
    mass[a] += dotA < 0 ? area2 / 4 : dotB < 0 || dotC < 0 ? area2 / 8 : (ab * wb + ac * wc) / 4;
  }
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = coincident[indices[t]!]!;
    const b: number = coincident[indices[t + 1]!]!;
    const c: number = coincident[indices[t + 2]!]!;
    if (!stiffness.has(a) && !stiffness.has(b) && !stiffness.has(c)) continue;
    const ux: number = positions[3 * b]! - positions[3 * a]!;
    const uy: number = positions[3 * b + 1]! - positions[3 * a + 1]!;
    const uz: number = positions[3 * b + 2]! - positions[3 * a + 2]!;
    const vx: number = positions[3 * c]! - positions[3 * a]!;
    const vy: number = positions[3 * c + 1]! - positions[3 * a + 1]!;
    const vz: number = positions[3 * c + 2]! - positions[3 * a + 2]!;
    const area2: number = Math.hypot(uy*vz-uz*vy, uz*vx-ux*vz, ux*vy-uy*vx);
    if (area2 === 0) continue;
    const ab: number = ux*ux+uy*uy+uz*uz;
    const ac: number = vx*vx+vy*vy+vz*vz;
    const da: number = ux*vx+uy*vy+uz*vz;
    const db: number = ab-da;
    const dc: number = ac-da;
    const bc: number = db+dc;
    corner(a, b, c, ab, ac, da, db, dc, area2);
    corner(b, c, a, bc, ab, db, dc, da, area2);
    corner(c, a, b, ac, bc, dc, da, db, area2);
  }
  const start: number[] = [0];
  const index: number[] = [];
  const value: number[] = [];
  const linear: Map<number, number[]> = new Map();
  for (const [i, v] of missing.entries()) {
    const row: Map<number, number> = stiffness.get(v)!;
    const column: Map<number, number> = new Map(row);
    for (const [k, weight] of row) {
      const factor: number = weight / mass[k]!;
      for (const [j, other] of stiffness.get(k)!)
        column.set(j,(column.get(j) ?? 0) + factor * other);
    }
    for (const [j, q] of column) {
      const position: number | undefined = unknown.get(j);
      if (position !== undefined) {
        if (position <= i) {
          index.push(position);
          value.push(q);
        }
        continue;
      }
      for (let k: number = 4 * j; k < 4 * j + 4; ++k) {
        if (weights[k] === 0) continue;
        const slot: number = boneIndices[k]!;
        let vector: number[] | undefined = linear.get(slot);
        if (vector === undefined) {
          vector = new Array<number>(n).fill(0);
          linear.set(slot, vector);
        }
        vector[i] = vector[i]! + q*weights[k]!;
      }
    }
    start.push(index.length);
  }
  const hessian: AutoMovieEngineSparseQuadratic.IMatrix = { rows:n, columns:n, start, index, value };
  const constraints: AutoMovieEngineSparseQuadratic.IMatrix = {
    rows:0, columns:n, start:new Array<number>(n + 1).fill(0), index:[], value:[],
  };
  const solver: AutoMovieEngineSparseQuadratic.IPrepared = AutoMovieEngineSparseQuadratic.prepare({ hessian, constraints });
  const columns: Map<AutoMovieSkinJoint, number[]> = new Map();
  for (const [slot, cost] of linear) {
    const result: AutoMovieEngineSparseQuadratic.ISolved | AutoMovieEngineSparseQuadratic.IRefused =
      solver.solve({ hessian, constraints, linear:cost, lower:[], upper:[] });
    if (!result.success) throw new Error(`Body weight inpainting failed for ${palette[slot]} (${result.type}).`);
    columns.set(palette[slot]!, result.x);
  }
  const row: Map<AutoMovieSkinJoint, number> = new Map();
  for (const [i, v] of missing.entries()) {
    row.clear();
    for (const [joint, values] of columns)
      if (values[i]! > 0) row.set(joint, values[i]!);
    if (row.size === 0) throw new Error(`No boundary weight reaches vertex ${v}.`);
    const binding: IAutoMovieHumanSkinWeightBinding = truncateAndNormalizeWeights(row, "hips", swapSkinJointSide);
    for (let k: number = 0; k < 4; ++k) {
      boneIndices[4 * v+k] = paletteIndex.get(binding.joints[k]!)!;
      weights[4 * v+k] = binding.weights[k]!;
    }
  }
}
