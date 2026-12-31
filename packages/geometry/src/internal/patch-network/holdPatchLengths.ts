import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { leastRows } from "../unknown-measures/leastRows";

import { HOLD_LENGTH_TOLERANCE } from "./HOLD_LENGTH_TOLERANCE";
import type { IPatchSide } from "./IPatchSide";

/**
 * One dilation mode per measured path. At shared vertices the modes add,
 * so every equation sees the effect of every other hold. A side outside a
 * path that ends at one of its corners follows that corner as a Bézier curve
 * with fixed controls. Report the first unsatisfied equation, including
 * incompatible or collapsed paths.
 */
export function holdPatchLengths(
  points: number[][],
  paths: readonly number[][],
  metres: readonly number[],
  sides: readonly IPatchSide[] = [],
): number {
  if (!paths.length) return -1;
  if (paths.length === 1) return fit(points, paths, metres, sides);

  // Paths can affect each other only through vertices moved by both modes.
  const parent: number[] = paths.map((_, i) => i);
  const owner: Map<number, number> = new Map();
  function root(i: number): number {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]!]!;
      i = parent[i]!;
    }
    return i;
  }
  for (let i: number = 0; i < paths.length; ++i) {
    for (const id of paths[i]!) {
      const other: number | undefined = owner.get(id);
      if (other === undefined) owner.set(id, i);
      else parent[root(i)] = root(other);
    }
  }
  const groups: Map<number, number[]> = new Map();
  for (let i: number = 0; i < paths.length; ++i) {
    const key: number = root(i);
    const group: number[] | undefined = groups.get(key);
    if (group) group.push(i);
    else groups.set(key, [i]);
  }
  if (groups.size === 1) return fit(points, paths, metres, sides);
  let missed: number = paths.length;
  for (const group of groups.values()) {
    if (group[0]! >= missed) break;
    const local: number = fit(
      points,
      group.map((i) => paths[i]!),
      group.map((i) => metres[i]!),
      sides,
    );
    if (local >= 0) missed = Math.min(missed, group[local]!);
  }
  return missed === paths.length ? -1 : missed;
}

function fit(
  points: number[][],
  paths: readonly number[][],
  metres: readonly number[],
  sides: readonly IPatchSide[],
): number {
  const measured: Set<number> = new Set(paths.flat());
  const originalIndex: Map<number, number> = new Map();
  const affectedIds: number[] = [];
  const originalCoords: number[] = [];
  const register = (id: number): number => {
    const existing: number | undefined = originalIndex.get(id);
    if (existing !== undefined) return existing;
    const slot: number = affectedIds.length;
    originalIndex.set(id, slot);
    affectedIds.push(id);
    const point: number[] = points[id]!;
    originalCoords.push(point[0]!, point[1]!, point[2]!);
    return slot;
  };
  const length = (path: number[]): number => {
    let total: number = 0;
    for (let i: number = 1; i < path.length; ++i) {
      const a: number[] = points[path[i - 1]!]!;
      const b: number[] = points[path[i]!]!;
      total += hypotBinary64(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
    }
    return total;
  };
  const modes = paths.map((path, i) => {
    const ids: Set<number> = new Set(path);
    let cx: number = 0;
    let cy: number = 0;
    let cz: number = 0;
    const invSize: number = 1 / ids.size;
    const modeIds: Int32Array = new Int32Array(ids.size);
    const slots: Int32Array = new Int32Array(ids.size);
    const rowOf: Map<number, number> = new Map();
    let cursor: number = 0;
    for (const id of ids) {
      const slot: number = register(id);
      rowOf.set(id, cursor);
      modeIds[cursor] = id;
      slots[cursor] = slot;
      ++cursor;
      cx += originalCoords[3 * slot]! * invSize;
      cy += originalCoords[3 * slot + 1]! * invSize;
      cz += originalCoords[3 * slot + 2]! * invSize;
    }
    const offsets: Float64Array = new Float64Array(3 * ids.size);
    for (let k: number = 0; k < ids.size; ++k) {
      const slot: number = slots[k]!;
      offsets[3 * k] = originalCoords[3 * slot]! - cx;
      offsets[3 * k + 1] = originalCoords[3 * slot + 1]! - cy;
      offsets[3 * k + 2] = originalCoords[3 * slot + 2]! - cz;
    }
    // Moving the ends of a Bézier side by a and b moves its point at t by
    // (1 - t)^n a + t^n b. Samples that no path measures move only once, after
    // the lengths are solved.
    const besideIds: number[] = [];
    const besideOffsets: number[] = [];
    const laterIds: number[] = [];
    const laterOffsets: number[] = [];
    for (const { ids: side, degree } of sides) {
      const steps: number = side.length - 1;
      if (steps < 2 || ids.has(side[1]!)) continue;
      const from: number | undefined = rowOf.get(side[0]!);
      const to: number | undefined = rowOf.get(side[steps]!);
      if (from === undefined && to === undefined) continue;
      const isMeasured: boolean = measured.has(side[1]!);
      const movedIds: number[] = isMeasured ? besideIds : laterIds;
      const movedOffsets: number[] = isMeasured ? besideOffsets : laterOffsets;
      for (let j: number = 1; j < steps; ++j) {
        const id: number = side[j]!;
        if (isMeasured) register(id);
        movedIds.push(id);
        const near: number = powBinary64(1 - j / steps, degree);
        const far: number = powBinary64(j / steps, degree);
        for (let c: number = 0; c < 3; ++c)
          movedOffsets.push(
            (from === undefined ? 0 : near * offsets[3 * from + c]!) +
              (to === undefined ? 0 : far * offsets[3 * to + c]!),
          );
      }
    }
    const span: number = length(path);
    const scale: number = span > 0 ? 2 * (1 + metres[i]! / span) : 0;
    return {
      modeIds, offsets, besideIds, besideOffsets, laterIds, laterOffsets, scale, span,
    };
  });
  function move(
    ids: ArrayLike<number>,
    offsets: ArrayLike<number>,
    shift: number,
  ): void {
    for (let k: number = 0; k < ids.length; ++k) {
      const point: number[] = points[ids[k]!]!;
      point[0]! += shift * offsets[3 * k]!;
      point[1]! += shift * offsets[3 * k + 1]!;
      point[2]! += shift * offsets[3 * k + 2]!;
    }
  }
  function settle(at: readonly number[]): void {
    for (let m: number = 0; m < modes.length; ++m) {
      const { laterIds, laterOffsets, scale } = modes[m]!;
      move(laterIds, laterOffsets, scale * (at[m]! - 0.5));
    }
  }
  const affectedCount: number = affectedIds.length;
  function residual(at: readonly number[]): number[] {
    for (let i: number = 0; i < affectedCount; ++i) {
      const point: number[] = points[affectedIds[i]!]!;
      point[0] = originalCoords[3 * i]!;
      point[1] = originalCoords[3 * i + 1]!;
      point[2] = originalCoords[3 * i + 2]!;
    }
    for (let m: number = 0; m < modes.length; ++m) {
      const { modeIds, offsets, besideIds, besideOffsets, scale } = modes[m]!;
      const shift: number = scale * (at[m]! - 0.5);
      move(modeIds, offsets, shift);
      move(besideIds, besideOffsets, shift);
    }
    const result: number[] = new Array<number>(paths.length);
    for (let i: number = 0; i < paths.length; ++i)
      result[i] = length(paths[i]!) - metres[i]!;
    return result;
  }
  // A single uniform dilation multiplies every chord by the same ratio.
  if (paths.length === 1) {
    const { span, scale } = modes[0]!;
    if (span === 0 || scale === Infinity) return 0;
    const shift: number = (metres[0]! - span) / span;
    const at: readonly number[] = [0.5 + shift / scale];
    const error: number = residual(at)[0]!;
    if (Math.abs(error) <= HOLD_LENGTH_TOLERANCE) {
      settle(at);
      return -1;
    }
    return 0;
  }
  const at = leastRows(
    residual,
    paths.map(() => 0.5),
    HOLD_LENGTH_TOLERANCE / 10,
  );
  const errors: number[] = residual(at);
  for (let i: number = 0; i < errors.length; ++i) {
    if (Math.abs(errors[i]!) <= HOLD_LENGTH_TOLERANCE) continue;
    return i;
  }
  settle(at);
  return -1;
}
