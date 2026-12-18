import type { IAutoMovieGarmentFabric } from "@automovie/interface";

import { projectSemidefinite } from "../garment-barrier/projectSemidefinite";
import type { IFabricBend } from "./IFabricBend";
import type { IFabricCurvature } from "./IFabricCurvature";
import type { IFabricElement } from "./IFabricElement";
import { yarnStress } from "./yarnStress";

/** An orthonormal basis of three corners' relative motions. */
const RELATIVE: readonly (readonly [number, number, number])[] = [
  [-Math.SQRT1_2, Math.SQRT1_2, 0],
  [-1 / Math.sqrt(6), -1 / Math.sqrt(6), 2 / Math.sqrt(6)],
];

/**
 * Emit the fabric's positive semidefinite tangent as 3 by 3 particle
 * blocks on and below the diagonal.
 *
 * Membrane: Codim-IPC 9c6cbe3a (Apache-2.0), `Library/FEM/Shell/MEMBRANE.h`,
 * `Compute_Membrane_Hessian`, which projects each element's 9 by 9 nodal
 * Hessian. That Hessian ignores common translation. It is therefore
 * projected over two orthonormal relative motions of the corners, where
 * the nonzero eigenvalues and their vectors are the same.
 *
 * Bending: Newton f895949fd4 (Apache-2.0),
 * `newton/_src/solvers/vbd/particle_vbd_kernels.py`,
 * `evaluate_dihedral_angle_based_bending_force_hessian`. Keep the outer
 * product of the angle derivatives, here of the three curvature
 * components each face integrates.
 *
 * Return false when a projection does not converge.
 */
export function prepareFabricTangent(
  fabric: IAutoMovieGarmentFabric,
  elements: readonly IFabricElement[],
  bends: readonly IFabricBend[],
  curvature: readonly (readonly IFabricCurvature[])[],
): (
  xyz: Float64Array,
  block: (row: number, column: number, values: Float64Array) => void,
) => boolean {
  const local: Float64Array = new Float64Array(36);
  const nodal: Float64Array = new Float64Array(36);
  const vectors: Float64Array = new Float64Array(36);
  const values: Float64Array = new Float64Array(18);
  const emitted: Float64Array = new Float64Array(9);
  const slopes: Float64Array = new Float64Array(12 * bends.length);
  // Each face's particles, and each hinge's places among them.
  const supports = curvature.map((weights) => {
    const vertices: number[] = [...new Set(weights.flatMap(({ bend }) => bends[bend]!.vertices))];
    return { vertices, rows: weights.map(({ bend, xx, xy, yy }) => ({
      bend, parts: [xx, Math.SQRT2 * xy, yy] as const,
      places: bends[bend]!.vertices.map((v) => vertices.indexOf(v)),
    })) };
  });
  const widest: number = supports.reduce((size, { vertices }) => Math.max(size, vertices.length), 0);
  const modes: Float64Array = new Float64Array(9 * widest);
  return (xyz, block): boolean => {
    for (const { vertices, area, warp, weft } of elements) {
      const a: number = 3 * vertices[0];
      const b: number = 3 * vertices[1];
      const c: number = 3 * vertices[2];
      const u: number[] = [];
      const v: number[] = [];
      for (let k: number = 0; k < 3; ++k) {
        const x: number = xyz[b + k]! - xyz[a + k]!;
        const y: number = xyz[c + k]! - xyz[a + k]!;
        u.push(warp[0] * x + warp[1] * y);
        v.push(weft[0] * x + weft[1] * y);
      }
      const s: number = yarnStress(fabric.warp, u[0]! * u[0]! + u[1]! * u[1]! + u[2]! * u[2]!);
      const t: number = yarnStress(fabric.weft, v[0]! * v[0]! + v[1]! * v[1]! + v[2]! * v[2]!);
      const g: number = fabric.shear * (u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!);
      for (let p: number = 0; p < 3; ++p)
        for (let q: number = 0; q < 3; ++q) {
          const same: number = p === q ? 1 : 0;
          local[6 * p + q] = s * same + fabric.warp * u[p]! * u[q]! + fabric.shear * v[p]! * v[q]!;
          local[6 * (3 + p) + 3 + q] = t * same + fabric.weft * v[p]! * v[q]! + fabric.shear * u[p]! * u[q]!;
          const mixed: number = g * same + fabric.shear * v[p]! * u[q]!;
          local[6 * p + 3 + q] = mixed;
          local[6 * (3 + q) + p] = mixed;
        }
      // Each yarn's corner gradient, resolved on the relative motions.
      const ends: readonly (readonly [number, number])[] = RELATIVE.map(
        ([first, second, third]) => [
          (second - first) * warp[0] + (third - first) * warp[1],
          (second - first) * weft[0] + (third - first) * weft[1],
        ]);
      for (const [i, [ui, vi]] of ends.entries())
        for (const [j, [uj, vj]] of ends.entries())
          for (let p: number = 0; p < 3; ++p)
            for (let q: number = 0; q < 3; ++q)
              nodal[6 * (3 * i + p) + 3 * j + q] = area *
                (ui * (uj * local[6 * p + q]! + vj * local[6 * p + 3 + q]!) +
                  vi * (uj * local[6 * (3 + p) + q]! + vj * local[6 * (3 + p) + 3 + q]!));
      if (!projectSemidefinite(6, nodal, vectors, values)) return false;
      for (let i: number = 0; i < 3; ++i)
        for (let j: number = 0; j < 3; ++j) {
          if (vertices[i]! < vertices[j]!) continue;
          emitted.fill(0);
          for (const [k, unit] of RELATIVE.entries())
            for (const [l, other] of RELATIVE.entries())
              for (let p: number = 0; p < 3; ++p)
                for (let q: number = 0; q < 3; ++q)
                  emitted[3 * p + q]! += unit[i]! * other[j]! * nodal[6 * (3 * k + p) + 3 * l + q]!;
          block(vertices[i]!, vertices[j]!, emitted);
        }
    }
    if (!fabric.bending) return true;
    for (const [i, bend] of bends.entries())
      bend.gradient(xyz, slopes.subarray(12 * i, 12 * i + 12));
    for (const [face, { vertices, rows }] of supports.entries()) {
      const stiffness: number = fabric.bending * elements[face]!.area;
      const size: number = 3 * vertices.length;
      modes.fill(0, 0, 3 * size);
      for (const { bend, parts, places } of rows)
        for (const [i, place] of places.entries())
          for (let mode: number = 0; mode < 3; ++mode)
            for (let axis: number = 0; axis < 3; ++axis)
              modes[size * mode + 3 * place + axis]! +=
                parts[mode]! * slopes[12 * bend + 3 * i + axis]!;
      for (const [i, row] of vertices.entries())
        for (const [j, column] of vertices.entries()) {
          if (row < column) continue;
          for (let p: number = 0; p < 3; ++p)
            for (let q: number = 0; q < 3; ++q) {
              let sum: number = 0;
              for (let mode: number = 0; mode < 3; ++mode)
                sum += modes[size * mode + 3 * i + p]! * modes[size * mode + 3 * j + q]!;
              emitted[3 * p + q] = stiffness * sum;
            }
          block(row, column, emitted);
        }
    }
    return true;
  };
}
