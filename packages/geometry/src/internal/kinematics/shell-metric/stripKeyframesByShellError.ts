import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IShellKeyframeStripOptions } from "./IShellKeyframeStripOptions";
import type { IShellKeyframeStripResult } from "./IShellKeyframeStripResult";
import { measureShellPointError } from "./measureShellPointError";

/**
 * Greedily strip interior keyframes in ascending object-space shell-point error
 * order while certifying that the worst-case displacement across every original
 * sample remains `<= toleranceMetres`.
 *
 * Endpoints `0` and `times.length - 1` and any `options.pinnedIndices` are
 * preserved verbatim. Uses a doubly-linked list and binary min-heap for
 * deterministic `O(N log N)` stripping.
 *
 * Source: `nfrechette/acl@8cd67970a1` (MIT),
 * `includes/acl/compression/impl/keyframe_stripping.h:40-130`.
 */
export function stripKeyframesByShellError(
  times: readonly number[],
  poses: readonly (readonly IAutoMovieRigidTransform[])[],
  shellRadii: readonly number[],
  toleranceMetres: number,
  evaluateInterpolated: (
    leftIndex: number,
    rightIndex: number,
    sampleTime: number,
    sampleIndex: number,
  ) => readonly IAutoMovieRigidTransform[],
  options?: IShellKeyframeStripOptions,
): IShellKeyframeStripResult {
  const count: number = times.length;
  if (poses.length !== count)
    throw new RangeError("Times and poses must have equal length.");
  if (toleranceMetres < 0)
    throw new RangeError("Shell error tolerance must be nonnegative.");
  if (count <= 2) {
    const keptIndices: number[] = [];
    for (let i: number = 0; i < count; ++i) keptIndices.push(i);
    return { keptIndices, maxErrorMetres: 0 };
  }

  const pinned: Uint8Array = new Uint8Array(count);
  pinned[0] = 1;
  pinned[count - 1] = 1;
  if (options?.pinnedIndices !== undefined) {
    for (let i: number = 0; i < options.pinnedIndices.length; ++i) {
      const idx: number = options.pinnedIndices[i]!;
      if (idx >= 0 && idx < count) pinned[idx] = 1;
    }
  }

  const alive: Uint8Array = new Uint8Array(count);
  alive.fill(1);
  const prev: Int32Array = new Int32Array(count);
  const next: Int32Array = new Int32Array(count);
  const version: Int32Array = new Int32Array(count);
  for (let i: number = 0; i < count; ++i) {
    prev[i] = i - 1;
    next[i] = i + 1;
  }

  function removalError(k: number): number {
    const left: number = prev[k]!;
    const right: number = next[k]!;
    let worst: number = 0;
    for (let j: number = left + 1; j < right; ++j) {
      const candidate: readonly IAutoMovieRigidTransform[] =
        evaluateInterpolated(left, right, times[j]!, j);
      const err: number = measureShellPointError(
        poses[j]!,
        candidate,
        shellRadii,
      );
      if (err > worst) worst = err;
    }
    return worst;
  }

  const heap: IHeapEntry[] = [];
  for (let i: number = 1; i < count - 1; ++i) {
    if (pinned[i] === 1) continue;
    heapPush(heap, { error: removalError(i), index: i, version: 0 });
  }

  let maxErrorMetres: number = 0;
  while (heap.length > 0) {
    const top: IHeapEntry = heapPop(heap);
    const k: number = top.index;
    if (alive[k] === 0 || version[k] !== top.version) continue;
    if (top.error > toleranceMetres) break;

    alive[k] = 0;
    if (top.error > maxErrorMetres) maxErrorMetres = top.error;
    const left: number = prev[k]!;
    const right: number = next[k]!;
    next[left] = right;
    prev[right] = left;

    if (pinned[left] === 0 && alive[left] === 1) {
      const nextVer: number = version[left]! + 1;
      version[left] = nextVer;
      heapPush(heap, {
        error: removalError(left),
        index: left,
        version: nextVer,
      });
    }
    if (pinned[right] === 0 && alive[right] === 1) {
      const nextVer: number = version[right]! + 1;
      version[right] = nextVer;
      heapPush(heap, {
        error: removalError(right),
        index: right,
        version: nextVer,
      });
    }
  }

  const keptIndices: number[] = [];
  for (let i: number = 0; i < count; ++i)
    if (alive[i] === 1) keptIndices.push(i);
  return { keptIndices, maxErrorMetres };
}

interface IHeapEntry {
  readonly error: number;
  readonly index: number;
  readonly version: number;
}

function entryPrecedes(a: IHeapEntry, b: IHeapEntry): boolean {
  return a.error !== b.error ? a.error < b.error : a.index < b.index;
}

function heapPush(heap: IHeapEntry[], entry: IHeapEntry): void {
  let pos: number = heap.length;
  heap.push(entry);
  while (pos > 0) {
    const parent: number = (pos - 1) >> 1;
    if (!entryPrecedes(heap[pos]!, heap[parent]!)) break;
    const tmp: IHeapEntry = heap[parent]!;
    heap[parent] = heap[pos]!;
    heap[pos] = tmp;
    pos = parent;
  }
}

function heapPop(heap: IHeapEntry[]): IHeapEntry {
  const top: IHeapEntry = heap[0]!;
  const last: IHeapEntry = heap.pop()!;
  if (heap.length > 0) {
    heap[0] = last;
    let pos: number = 0;
    const len: number = heap.length;
    for (;;) {
      const left: number = (pos << 1) + 1;
      const right: number = left + 1;
      let smallest: number = pos;
      if (left < len && entryPrecedes(heap[left]!, heap[smallest]!))
        smallest = left;
      if (right < len && entryPrecedes(heap[right]!, heap[smallest]!))
        smallest = right;
      if (smallest === pos) break;
      const tmp: IHeapEntry = heap[pos]!;
      heap[pos] = heap[smallest]!;
      heap[smallest] = tmp;
      pos = smallest;
    }
  }
  return top;
}
