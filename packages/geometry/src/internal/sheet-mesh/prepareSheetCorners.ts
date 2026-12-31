import type { IAutoMovieMeshQueryHierarchy, IAutoMovieVector3 } from "@automovie/interface";

import { MESH_LEAF_SIZE } from "../mesh-query-hierarchy/MESH_LEAF_SIZE";
import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";

interface ICorner extends IAutoMovieMeshQueryHierarchy.IEntry {
  readonly index: number;
}

/**
 * Search a growing list of corners. A full leaf joins consecutive blocks
 * of equal size, so adding one vertex never requires rebuilding every
 * earlier block separately. Blocks contain only first occurrences during
 * welding, then means and any centres already emitted during fan division.
 */
export function prepareSheetCorners(near: number) {
  const blocks: {
    readonly entries: ICorner[];
    readonly root: IAutoMovieMeshQueryHierarchy<ICorner>;
  }[] = [];
  let pending: ICorner[] = [];
  return { add, visit };

  function add({ x, y, z }: IAutoMovieVector3, index: number): void {
    const position = [x, y, z];
    pending.push({ index, low: position, high: position, centre: position });
    if (pending.length < MESH_LEAF_SIZE) return;
    while (blocks.length && blocks[blocks.length - 1]!.entries.length === pending.length)
      pending = blocks.pop()!.entries.concat(pending);
    blocks.push({ entries: pending, root: buildMeshQueryHierarchy(pending) });
    pending = [];
  }

  function visit(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    accept: (index: number) => void,
  ): void {
    const lx = Math.min(a.x, b.x), hx = Math.max(a.x, b.x);
    const ly = Math.min(a.y, b.y), hy = Math.max(a.y, b.y);
    const lz = Math.min(a.z, b.z), hz = Math.max(a.z, b.z);
    for (const block of blocks) walk(block.root);
    for (const point of pending) if (meets(point)) accept(point.index);

    function meets({ low, high }: Pick<ICorner, "low" | "high">): boolean {
      return low[0]! - hx <= near && lx - high[0]! <= near &&
        low[1]! - hy <= near && ly - high[1]! <= near &&
        low[2]! - hz <= near && lz - high[2]! <= near;
    }

    function walk(node: IAutoMovieMeshQueryHierarchy<ICorner>): void {
      if (!meets(node)) return;
      if (node.type === "branch") {
        walk(node.left);
        walk(node.right);
      } else for (const point of node.triangles)
        if (meets(point)) accept(point.index);
    }
  }
}
