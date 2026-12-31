import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { MESH_LEAF_SIZE } from "../mesh-query-hierarchy/MESH_LEAF_SIZE";
import { partitionMeshQueryHierarchy } from "../mesh-query-hierarchy/partitionMeshQueryHierarchy";

const EMPTY: readonly never[] = Object.freeze([]);

function assertOrderedBounds(min: IAutoMovieVector3, max: IAutoMovieVector3): void {
  if (min.x > max.x || min.y > max.y || min.z > max.z)
    throw new RangeError("Expected finite ordered world bounds");
}

function midpoint(lo: number, hi: number): number {
  return Math.abs(lo) === Infinity || Math.abs(hi) === Infinity ? lo : (lo + hi) * 0.5;
}

/**
 * Find the shapes whose bounds meet those of a query, touching ones too, in the order given.
 *
 * Uses a flat contiguous typed-array BVH (or direct linear bounds slab for tiny sets)
 * to eliminate per-query object chasing, closure allocation, and redundant sorting.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): a tree over the bounds
 */
export function collisionIndex<T extends Pick<IAutoMovieEnvironmentCollisionShape, "bounds"> = IAutoMovieEnvironmentCollisionShape>(
  shapes: readonly T[],
): (query: IAutoMovieWorldBounds) => readonly T[] {
  const n: number = shapes.length;
  if (n === 0) {
    return ({ min, max }: IAutoMovieWorldBounds): readonly T[] => {
      assertOrderedBounds(min, max);
      return EMPTY;
    };
  }

  if (n <= MESH_LEAF_SIZE) {
    const slab: Float64Array = new Float64Array(n * 6);
    for (let i: number = 0; i < n; ++i) {
      const { min, max } = shapes[i]!.bounds;
      const o: number = i * 6;
      slab[o] = min.x;
      slab[o + 1] = min.y;
      slab[o + 2] = min.z;
      slab[o + 3] = max.x;
      slab[o + 4] = max.y;
      slab[o + 5] = max.z;
    }
    return ({ min, max }: IAutoMovieWorldBounds): readonly T[] => {
      assertOrderedBounds(min, max);
      const qMinX: number = min.x;
      const qMinY: number = min.y;
      const qMinZ: number = min.z;
      const qMaxX: number = max.x;
      const qMaxY: number = max.y;
      const qMaxZ: number = max.z;
      let out: T[] | undefined;
      for (let i: number = 0, o: number = 0; i < n; ++i, o += 6) {
        if (
          slab[o]! <= qMaxX && slab[o + 3]! >= qMinX &&
          slab[o + 1]! <= qMaxY && slab[o + 4]! >= qMinY &&
          slab[o + 2]! <= qMaxZ && slab[o + 5]! >= qMinZ
        ) {
          if (out === undefined) out = [shapes[i]!];
          else out.push(shapes[i]!);
        }
      }
      return out ?? EMPTY;
    };
  }

  const find = hierarchy(n, (i) => shapes[i]!.bounds);
  return (query) => collect(shapes, find(query));
}

type Bounded = Pick<IAutoMovieEnvironmentCollisionShape, "bounds">;
type Find = (query: IAutoMovieWorldBounds) => readonly number[];

function collect<T>(shapes: readonly T[], hits: readonly number[]): readonly T[] {
  if (!hits.length) return EMPTY;
  const out: T[] = new Array<T>(hits.length);
  for (let i = 0; i < hits.length; ++i) out[i] = shapes[hits[i]!]!;
  return out;
}

export namespace collisionIndex {
  /** One tree with the rows that it was built from. */
  export interface IBase<T> {
    readonly shapes: readonly T[];
    readonly bounds: readonly IAutoMovieWorldBounds[];
    readonly find: Find;
  }

  /**
   * Index one version of a list at its first query, on the tree of another version where few rows differ.
   *
   * Every version compares its rows with those of the tree itself, so edits never form a chain.
   *
   * @param previous The tree of the version before, passed on until this version has its own.
   */
  export function retained<T extends Bounded>(read: () => readonly T[], previous?: IBase<T>) {
    let base: IBase<T> | undefined = previous;
    let selected: ((query: IAutoMovieWorldBounds) => readonly T[]) | undefined;
    return {
      base: () => base,
      within(query: IAutoMovieWorldBounds, original: IBase<T> | undefined = base): readonly T[] {
        if (!selected) {
          assertOrderedBounds(query.min, query.max);
          const shapes = read();
          if (shapes.length <= MESH_LEAF_SIZE) {
            selected = collisionIndex(shapes);
            base = undefined;
          } else {
            // The comparison and a new tree share one read of each row, and the tree reads them all.
            const bounds: IAutoMovieWorldBounds[] = new Array<IAutoMovieWorldBounds>(shapes.length);
            const boundsOf = (i: number): IAutoMovieWorldBounds => {
              bounds[i] ??= shapes[i]!.bounds;
              return bounds[i]!;
            };
            selected = original && replace(original, shapes, boundsOf);
            if (selected) base = original;
            else {
              const find = hierarchy(shapes.length, boundsOf);
              base = { shapes, bounds, find };
              selected = (bound) => collect(shapes, find(bound));
            }
          }
        }
        return selected(query);
      },
    };
  }
}

/** A tree holds bounds alone. The sign of a zero changes none of its comparisons. */
function sameBounds(a: IAutoMovieWorldBounds, b: IAutoMovieWorldBounds): boolean {
  return a === b || (
    a.min.x === b.min.x && a.min.y === b.min.y && a.min.z === b.min.z &&
    a.max.x === b.max.x && a.max.y === b.max.y && a.max.z === b.max.z
  );
}

/**
 * Leave the tree unchanged and test at most one leaf's worth of rows beside it, or answer nothing
 * where more of them differ.
 *
 * Compare lists of one length once by ordinal. Otherwise replace the run between the common
 * head and tail. The tail keeps its order under new ordinals.
 */
function replace<T extends Bounded>(
  { shapes: prior, bounds, find }: collisionIndex.IBase<T>,
  shapes: readonly T[],
  boundsOf: (i: number) => IAutoMovieWorldBounds,
): ((query: IAutoMovieWorldBounds) => readonly T[]) | undefined {
  const same = (i: number, j: number): boolean =>
    prior[i] === shapes[j] || sameBounds(bounds[i]!, boundsOf(j));
  const few = (count: number): boolean => count <= MESH_LEAF_SIZE && count * 2 < shapes.length;
  const shift: number = shapes.length - prior.length;
  let head: number = 0;
  const removed = new Set<number>();
  const added: { readonly index: number; readonly bounds: IAutoMovieWorldBounds }[] = [];
  if (shift === 0) {
    for (let i: number = 0; i < shapes.length; ++i) {
      if (same(i, i)) continue;
      removed.add(i);
      added.push({ index: i, bounds: boundsOf(i) });
      if (!few(removed.size)) return undefined;
    }
  } else {
    if (!few(Math.abs(shift))) return undefined;
    const common: number = Math.min(prior.length, shapes.length);
    while (head < common && same(head, head)) ++head;
    let tail: number = 0;
    while (tail < common - head && same(prior.length - 1 - tail, shapes.length - 1 - tail)) ++tail;
    if (!few(prior.length - tail - head) || !few(shapes.length - tail - head)) return undefined;
    for (let i: number = head; i < prior.length - tail; ++i) removed.add(i);
    for (let i: number = head; i < shapes.length - tail; ++i) added.push({ index: i, bounds: boundsOf(i) });
  }
  if (!removed.size && !added.length) return (bound) => collect(shapes, find(bound));
  const replacements = collisionIndex(added);
  return (bound) => {
    const old = find(bound);
    const fresh = replacements(bound);
    const out: T[] = [];
    let next: number = 0;
    for (const i of old) {
      if (removed.has(i)) continue;
      const index: number = i < head ? i : i + shift;
      while (next < fresh.length && fresh[next]!.index < index) out.push(shapes[fresh[next++]!.index]!);
      out.push(shapes[index]!);
    }
    while (next < fresh.length) out.push(shapes[fresh[next++]!.index]!);
    return out;
  };
}

function hierarchy(n: number, boundsOf: (i: number) => IAutoMovieWorldBounds): Find {
  // At the last full level every group has MESH_LEAF_SIZE to twice that many entries.
  // Stable median splits differ by at most one entry, so each excess entry
  // forces one further split until all groups split. A full binary tree has 2L-1 nodes.
  let groups: number = 1;
  while (2 * groups * MESH_LEAF_SIZE <= n) groups *= 2;
  const leaves: number = groups + Math.min(groups, n - groups * MESH_LEAF_SIZE);
  const nodeCount: number = 2 * leaves - 1;
  const nodeBounds: Float64Array = new Float64Array(nodeCount * 6);
  const nodeMeta: Int32Array = new Int32Array(nodeCount * 2);
  const leafBounds: Float64Array = new Float64Array(n * 6);
  const leafIndices: Int32Array = new Int32Array(n);
  let nextNode: number = 0;
  function node(
    left: number, right: number,
    lx: number, ly: number, lz: number, hx: number, hy: number, hz: number,
  ): number {
    const id: number = nextNode++;
    const offset: number = id * 6;
    nodeBounds[offset] = lx;
    nodeBounds[offset + 1] = ly;
    nodeBounds[offset + 2] = lz;
    nodeBounds[offset + 3] = hx;
    nodeBounds[offset + 4] = hy;
    nodeBounds[offset + 5] = hz;
    nodeMeta[id * 2] = left;
    nodeMeta[id * 2 + 1] = right;
    return id;
  }
  const root: number = partitionMeshQueryHierarchy<number>(
    n,
    (write) => {
      for (let i: number = 0; i < n; ++i) {
        const { min, max } = boundsOf(i);
        const { x: lx, y: ly, z: lz } = min;
        const { x: hx, y: hy, z: hz } = max;
        write(i, lx, ly, lz, hx, hy, hz, midpoint(lx, hx), midpoint(ly, hy), midpoint(lz, hz));
      }
    },
    (order, from, to, bounds, lx, ly, lz, hx, hy, hz) => {
      for (let i: number = from; i < to; ++i) {
        const index: number = order[i]!;
        const offset: number = i * 6;
        leafBounds[offset] = bounds.lowX[index]!;
        leafBounds[offset + 1] = bounds.lowY[index]!;
        leafBounds[offset + 2] = bounds.lowZ[index]!;
        leafBounds[offset + 3] = bounds.highX[index]!;
        leafBounds[offset + 4] = bounds.highY[index]!;
        leafBounds[offset + 5] = bounds.highZ[index]!;
        leafIndices[i] = index;
      }
      return node(~from, to - from, lx, ly, lz, hx, hy, hz);
    },
    node,
  );
  const base: number = root * 6;

  return ({ min, max }: IAutoMovieWorldBounds): readonly number[] => {
    assertOrderedBounds(min, max);
    const qMinX: number = min.x;
    const qMinY: number = min.y;
    const qMinZ: number = min.z;
    const qMaxX: number = max.x;
    const qMaxY: number = max.y;
    const qMaxZ: number = max.z;
    if (
      nodeBounds[base]! > qMaxX || nodeBounds[base + 3]! < qMinX ||
      nodeBounds[base + 1]! > qMaxY || nodeBounds[base + 4]! < qMinY ||
      nodeBounds[base + 2]! > qMaxZ || nodeBounds[base + 5]! < qMinZ
    ) {
      return EMPTY;
    }

    const stack: number[] = [root];
    let sp: number = 1;
    let hits: number[] | undefined;
    let lastIdx: number = -1;
    let ordered: boolean = true;

    while (sp > 0) {
      const nodeId: number = stack[--sp]!;
      const meta0: number = nodeMeta[nodeId * 2]!;
      if (meta0 >= 0) {
        const rightId: number = nodeMeta[nodeId * 2 + 1]!;
        const rbo: number = rightId * 6;
        if (
          nodeBounds[rbo]! <= qMaxX && nodeBounds[rbo + 3]! >= qMinX &&
          nodeBounds[rbo + 1]! <= qMaxY && nodeBounds[rbo + 4]! >= qMinY &&
          nodeBounds[rbo + 2]! <= qMaxZ && nodeBounds[rbo + 5]! >= qMinZ
        ) {
          stack[sp++] = rightId;
        }
        const lbo: number = meta0 * 6;
        if (
          nodeBounds[lbo]! <= qMaxX && nodeBounds[lbo + 3]! >= qMinX &&
          nodeBounds[lbo + 1]! <= qMaxY && nodeBounds[lbo + 4]! >= qMinY &&
          nodeBounds[lbo + 2]! <= qMaxZ && nodeBounds[lbo + 5]! >= qMinZ
        ) {
          stack[sp++] = meta0;
        }
      } else {
        const start: number = ~meta0;
        const end: number = start + nodeMeta[nodeId * 2 + 1]!;
        for (let k: number = start, lo: number = start * 6; k < end; ++k, lo += 6) {
          if (
            leafBounds[lo]! <= qMaxX && leafBounds[lo + 3]! >= qMinX &&
            leafBounds[lo + 1]! <= qMaxY && leafBounds[lo + 4]! >= qMinY &&
            leafBounds[lo + 2]! <= qMaxZ && leafBounds[lo + 5]! >= qMinZ
          ) {
            const idx: number = leafIndices[k]!;
            if (hits === undefined) {
              hits = [idx];
              lastIdx = idx;
            } else {
              if (idx < lastIdx) ordered = false;
              lastIdx = idx;
              hits.push(idx);
            }
          }
        }
      }
    }

    if (hits === undefined) return EMPTY;
    if (!ordered) hits.sort((a: number, b: number): number => a - b);
    return hits;
  };
}
