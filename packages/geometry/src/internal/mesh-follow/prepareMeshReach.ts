import { popBinaryMinHeap } from "../priority-queue/popBinaryMinHeap";
import { pushBinaryMinHeap } from "../priority-queue/pushBinaryMinHeap";
import type { IMeshSheet } from "./IMeshSheet";
import { measureMeshFace } from "./measureMeshFace";

/** A face enters the connected patch when a path to it fits inside the ball. */
interface IReach {
  readonly face: number;
  readonly square: number;
}

function before(a: IReach, b: IReach): boolean {
  return a.square < b.square || (a.square === b.square && a.face < b.face);
}

/**
 * Share a connected search across all lattice corners at one home.
 * Expand in order of the smallest ball admitting a path. The first expanded
 * neighbour to discover a face has the cheapest path to any of its neighbours
 * already reached, and the face's own distance is independent of that path.
 * Thus the maximum of the two costs is final at discovery.
 */
export function prepareMeshReach(
  sheet: IMeshSheet,
  positions: ArrayLike<number>,
  from: number,
  [x, y, z]: readonly [number, number, number],
) {
  const queue: IReach[] = [{ face: from, square: 0 }];
  const costs = new Map<number, number>([[from, 0]]);
  const reached: IReach[] = [];
  const shares = new Float64Array(3);
  return {
    includes(face: number, radius: number): boolean {
      const limit = radius * radius;
      while (!costs.has(face) && queue.length && queue[0]!.square <= limit)
        expand();
      const cost = costs.get(face);
      return cost !== undefined && cost <= limit;
    },
    within(radius: number): readonly number[] {
      const limit = radius * radius;
      while (queue.length && queue[0]!.square <= limit) expand();
      const faces: number[] = [];
      for (const entry of reached) {
        if (entry.square > limit) break;
        faces.push(entry.face);
      }
      return faces;
    },
  };

  function expand(): void {
    const current = popBinaryMinHeap(queue, before);
    reached.push(current);
    for (let corner = 0; corner < 3; ++corner) {
      const row = sheet.indices[3 * current.face + corner]!;
      for (let i = sheet.starts[row]!; i < sheet.starts[row + 1]!; ++i) {
        const face = sheet.faces[i]!;
        if (costs.has(face)) continue;
        const distance = measureMeshFace(sheet.indices, positions, face, x, y, z, shares);
        const square = Math.max(current.square, distance);
        costs.set(face, square);
        if (square >= 0) pushBinaryMinHeap(queue, { face, square }, before);
      }
    }
  }
}
