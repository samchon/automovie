import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { leastRows } from "../unknown-measures/leastRows";

/** Derived mesh/visual hold tolerance (10 µm, 100x tighter than DRAWN_DEVIATION = 1 mm). */
const HOLD_LENGTH_TOLERANCE: number = 1e-5;

/**
 * One dilation mode per measured path. At shared vertices the modes add,
 * so every equation sees the effect of every other hold. Report the first
 * unsatisfied equation, including incompatible or collapsed paths.
 */
export function holdPatchLengths(
  points: number[][],
  paths: readonly number[][],
  metres: readonly number[],
  observe?: () => void,
): number {
  if (!paths.length) return -1;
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
    let cursor: number = 0;
    for (const id of ids) {
      const slot: number = register(id);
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
    const span: number = length(path);
    const scale: number = span > 0 ? 2 * (1 + metres[i]! / span) : 0;
    return { modeIds, offsets, scale };
  });
  const affectedCount: number = affectedIds.length;
  function residual(at: readonly number[]): number[] {
    observe?.();
    for (let i: number = 0; i < affectedCount; ++i) {
      const point: number[] = points[affectedIds[i]!]!;
      point[0] = originalCoords[3 * i]!;
      point[1] = originalCoords[3 * i + 1]!;
      point[2] = originalCoords[3 * i + 2]!;
    }
    for (let m: number = 0; m < modes.length; ++m) {
      const { modeIds, offsets, scale } = modes[m]!;
      const shift: number = scale * (at[m]! - 0.5);
      for (let k: number = 0; k < modeIds.length; ++k) {
        const point: number[] = points[modeIds[k]!]!;
        point[0]! += shift * offsets[3 * k]!;
        point[1]! += shift * offsets[3 * k + 1]!;
        point[2]! += shift * offsets[3 * k + 2]!;
      }
    }
    const result: number[] = new Array<number>(paths.length);
    for (let i: number = 0; i < paths.length; ++i)
      result[i] = length(paths[i]!) - metres[i]!;
    return result;
  }
  const at = leastRows(
    residual,
    paths.map(() => 0.5),
    HOLD_LENGTH_TOLERANCE / 10,
  );
  return residual(at).findIndex((value) => Math.abs(value) > HOLD_LENGTH_TOLERANCE);
}
