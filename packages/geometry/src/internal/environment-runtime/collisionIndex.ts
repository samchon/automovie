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

  const find = hierarchy(shapes);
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
  /** A posed layout can share an already queried rest tree. Never chain edited indexes. */
  export function retained<T extends Bounded>(read: () => readonly T[]) {
    type Base = { readonly shapes: readonly T[]; readonly find: Find };
    let base: Base | undefined;
    let selected: ((query: IAutoMovieWorldBounds) => readonly T[]) | undefined;
    return {
      base: () => base,
      within(query: IAutoMovieWorldBounds, original?: Base): readonly T[] {
        if (!selected) {
          assertOrderedBounds(query.min, query.max);
          const shapes = read();
          if (shapes.length <= MESH_LEAF_SIZE) selected = collisionIndex(shapes);
          else {
            if (original && original.shapes.length === shapes.length)
              selected = replace(original.shapes, shapes, original.find);
            if (!selected) {
              const find = hierarchy(shapes);
              base = { shapes, find };
              selected = (bound) => collect(shapes, find(bound));
            }
          }
        }
        return selected(query);
      },
    };
  }
}

/** Replace at most one leaf's worth of ordinals, retaining the rest tree unchanged. */
function replace<T extends Bounded>(
  prior: readonly T[], shapes: readonly T[], find: Find,
): ((query: IAutoMovieWorldBounds) => readonly T[]) | undefined {
  const removed = new Set<number>();
  for (let i = 0; i < shapes.length; ++i) {
    if (prior[i] === shapes[i]) continue;
    removed.add(i);
    if (removed.size > MESH_LEAF_SIZE || removed.size * 2 >= shapes.length) return undefined;
  }
  if (!removed.size) return (bound) => collect(shapes, find(bound));
  const replacements = collisionIndex(Array.from(removed, (index) => ({ index, bounds: shapes[index]!.bounds })));
  return (bound) => {
    const old = find(bound);
    const added = replacements(bound);
    const out: T[] = [];
    let next = 0;
    for (const i of old) {
      if (removed.has(i)) continue;
      while (next < added.length && added[next]!.index < i) out.push(shapes[added[next++]!.index]!);
      out.push(shapes[i]!);
    }
    while (next < added.length) out.push(shapes[added[next++]!.index]!);
    return out;
  };
}

function hierarchy(shapes: readonly Bounded[]): Find {
  const n = shapes.length;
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
        const { min, max } = shapes[i]!.bounds;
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
