import type { IMovedFrame } from "./IMovedFrame";

/**
 * Merge the two paths in scene order. A shared rigid motion changes neither
 * a relative frame nor the normal distance. Omitting it here prevents a
 * rounding residue from joining unrelated blocks of a ranked solve.
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco/blob/main/src/engine/engine_core_util.c) merges joint chains with skipcommon.
 */
export function relativeColumns(
  a: IMovedFrame,
  b: IMovedFrame,
): {
  readonly indices: readonly number[];
  readonly a: Float64Array;
  readonly b: Float64Array;
} | null {
  const left = a.active;
  const right = b.active;
  if (left === undefined || right === undefined) return null;
  const same: boolean = a.chain !== undefined &&
    a.chain.sweep === b.chain?.sweep;
  const indices: number[] = [];
  let i: number = 0;
  let j: number = 0;
  while (i < left.length || j < right.length) {
    const x: number = left[i] ?? Infinity;
    const y: number = right[j] ?? Infinity;
    if (x !== y || !same) indices.push(Math.min(x, y));
    if (x <= y) ++i;
    if (x >= y) ++j;
  }
  const last: number = a.columns.length / 6 - 1;
  if (same) {
    const first = a.chain!;
    const second = b.chain!;
    const shared: number[] = [];
    let next = 0;
    for (const freedom of first.moving) {
      while (next < second.moving.length && second.moving[next]! < freedom)
        ++next;
      if (second.moving[next] === freedom) shared.push(freedom);
    }
    if (
      shared.length === first.moving.length &&
      shared.length === second.moving.length
    )
      return { indices, a: a.columns, b: b.columns };
    if (shared.length !== 0) {
      indices.push(last);
      return { indices, a: first.without(shared), b: second.without(shared) };
    }
  }
  indices.push(last);
  return { indices, a: a.columns, b: b.columns };
}
