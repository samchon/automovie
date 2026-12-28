import type {
  IAutoMovieMeshMorphTarget,
  IAutoMoviePartForm,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IModelForm } from "../model-form/IModelForm";
import { formingTarget } from "../model-runtime/formingTarget";

/**
 * Compute conservative upper bounds in metres on the greatest surface point
 * displacement between each adjacent pair of rows of a leaf form, without
 * building any second physical solid.
 *
 * When drawn morph targets were produced by `reshapeModelForms`, takes the exact
 * maximum Euclidean displacement across all morph vertices between row `k` and
 * row `k + 1`. Otherwise falls back to exact analytic bounds from shape dimensions.
 */
export function measureFormRowTravel(
  form: IAutoMoviePartForm,
  restShape: IAutoMoviePartLeaf.Shape,
  drawnForms: readonly IModelForm[],
): readonly number[] {
  const count: number = form.rows.length;
  const travels: number[] = new Array(count).fill(0);
  if (count < 2) return travels;

  const restIndex: number = form.rows.findIndex((row) => row.shape === undefined);
  const targetNames: readonly (string | null)[] = form.rows.map((row, k) =>
    row.shape === undefined ? null : formingTarget(form.control, k),
  );

  // Extract morph target maps per drawn piece if every non-rest row is present.
  let allTargetsPresent: boolean = drawnForms.length > 0;
  const morphsByPiece: Map<string, IAutoMovieMeshMorphTarget>[] = [];
  for (const piece of drawnForms) {
    if (piece.geometry.type !== "mesh" || !piece.geometry.mesh.targets?.length) {
      allTargetsPresent = false;
      break;
    }
    const map = new Map<string, IAutoMovieMeshMorphTarget>();
    for (const target of piece.geometry.mesh.targets) map.set(target.name, target);
    for (let k: number = 0; k < count; ++k) {
      if (k === restIndex) continue;
      const name: string | null = targetNames[k] ?? null;
      if (name === null || !map.has(name)) {
        allTargetsPresent = false;
        break;
      }
    }
    if (!allTargetsPresent) break;
    morphsByPiece.push(map);
  }

  for (let k: number = 0; k < count - 1; ++k) {
    if (allTargetsPresent) {
      let maxDisp: number = 0;
      const nameA: string | null = targetNames[k] ?? null;
      const nameB: string | null = targetNames[k + 1] ?? null;
      for (const map of morphsByPiece) {
        const targetA = nameA !== null ? map.get(nameA) : undefined;
        const targetB = nameB !== null ? map.get(nameB) : undefined;
        const sparseA = targetA?.indices;
        const sparseB = targetB?.indices;
        if (sparseA || sparseB) {
          const verts = new Map<number, [number, number, number]>();
          const accumulate = (
            target: IAutoMovieMeshMorphTarget | undefined,
            sign: number,
          ): void => {
            if (!target) return;
            const pos = target.positions;
            const idx = target.indices;
            if (idx) {
              for (let j: number = 0; j < idx.length; ++j) {
                const v: number = idx[j]!;
                const prev = verts.get(v) ?? [0, 0, 0];
                prev[0] += sign * pos[3 * j]!;
                prev[1] += sign * pos[3 * j + 1]!;
                prev[2] += sign * pos[3 * j + 2]!;
                verts.set(v, prev);
              }
            } else {
              for (let j: number = 0; 3 * j + 2 < pos.length; ++j) {
                const prev = verts.get(j) ?? [0, 0, 0];
                prev[0] += sign * pos[3 * j]!;
                prev[1] += sign * pos[3 * j + 1]!;
                prev[2] += sign * pos[3 * j + 2]!;
                verts.set(j, prev);
              }
            }
          };
          accumulate(targetA, -1);
          accumulate(targetB, 1);
          for (const [dx, dy, dz] of verts.values()) {
            const d: number = hypotBinary64(dx, dy, dz);
            if (d > maxDisp) maxDisp = d;
          }
          continue;
        }
        const deltaA = targetA?.positions;
        const deltaB = targetB?.positions;
        const len: number = deltaA?.length ?? deltaB?.length ?? 0;
        for (let i: number = 0; i + 2 < len; i += 3) {
          const dx: number = (deltaB ? deltaB[i]! : 0) - (deltaA ? deltaA[i]! : 0);
          const dy: number = (deltaB ? deltaB[i + 1]! : 0) - (deltaA ? deltaA[i + 1]! : 0);
          const dz: number = (deltaB ? deltaB[i + 2]! : 0) - (deltaA ? deltaA[i + 2]! : 0);
          const d: number = hypotBinary64(dx, dy, dz);
          if (d > maxDisp) maxDisp = d;
        }
      }
      // Account for 1-ulp rounding in vertex delta subtraction.
      travels[k] = maxDisp * (1 + 8 * Number.EPSILON);
    } else {
      const s0: IAutoMoviePartLeaf.Shape = form.rows[k]!.shape ?? restShape;
      const s1: IAutoMoviePartLeaf.Shape = form.rows[k + 1]!.shape ?? restShape;
      travels[k] = analyticShapeTravel(s0, s1);
    }
  }
  return travels;
}

function analyticShapeTravel(
  a: IAutoMoviePartLeaf.Shape,
  b: IAutoMoviePartLeaf.Shape,
): number {
  if (a.type !== b.type) return Infinity;
  if (a.type === "box" && b.type === "box") {
    return 0.5 * hypotBinary64(b.width - a.width, b.height - a.height, b.depth - a.depth);
  }
  if (a.type === "sphere" && b.type === "sphere") {
    return Math.abs(b.radius - a.radius);
  }
  if (a.type === "capsule" && b.type === "capsule") {
    // Capsule pole sits at halfLength + radius = height/2 + radius, so both deltas add along the axis.
    return Math.abs(b.radius - a.radius) + 0.5 * Math.abs(b.height - a.height);
  }
  if (
    (a.type === "cylinder" && b.type === "cylinder") ||
    (a.type === "cone" && b.type === "cone")
  ) {
    return hypotBinary64(b.radius - a.radius, 0.5 * (b.height - a.height), 0);
  }
  if (
    a.type === "extrusion" &&
    b.type === "extrusion" &&
    !a.course &&
    !b.course &&
    a.depth !== undefined &&
    b.depth !== undefined
  ) {
    const outerMax: number = ringPairTravel(a.outer, b.outer);
    if (outerMax < Infinity) {
      // Check matching holes as well; decline mismatched or non-point holes conservatively.
    } else {
      return Infinity;
    }
    const holesA = a.holes ?? [];
    const holesB = b.holes ?? [];
    if (holesA.length !== holesB.length) return Infinity;
    let maxXY: number = outerMax;
    for (let h: number = 0; h < holesA.length; ++h) {
      const holeMax: number = ringPairTravel(holesA[h]!, holesB[h]!);
      if (holeMax < Infinity) {
        if (holeMax > maxXY) maxXY = holeMax;
      } else {
        return Infinity;
      }
    }
    return hypotBinary64(maxXY, 0.5 * (b.depth - a.depth), 0);
  }
  return Infinity;
}

function ringPairTravel(
  ringA: readonly unknown[],
  ringB: readonly unknown[],
): number {
  if (ringA.length !== ringB.length) return Infinity;
  let maxXY: number = 0;
  for (let i: number = 0; i < ringA.length; ++i) {
    const pa = ringA[i];
    const pb = ringB[i];
    if (
      typeof pa === "object" &&
      pa !== null &&
      "x" in pa &&
      "y" in pa &&
      typeof pb === "object" &&
      pb !== null &&
      "x" in pb &&
      "y" in pb &&
      typeof (pa as { x: unknown }).x === "number" &&
      typeof (pa as { y: unknown }).y === "number" &&
      typeof (pb as { x: unknown }).x === "number" &&
      typeof (pb as { y: unknown }).y === "number"
    ) {
      const d: number = hypotBinary64(
        (pb as { x: number }).x - (pa as { x: number }).x,
        (pb as { y: number }).y - (pa as { y: number }).y,
        0,
      );
      if (d > maxXY) maxXY = d;
    } else {
      return Infinity;
    }
  }
  return maxXY;
}
