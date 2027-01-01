import { popBinaryMinHeap } from "../priority-queue/popBinaryMinHeap";
import { pushBinaryMinHeap } from "../priority-queue/pushBinaryMinHeap";
import type { IMeshSheet } from "./IMeshSheet";
import { prepareMeshDistance } from "./prepareMeshDistance";

type Distance = ReturnType<ReturnType<typeof prepareMeshDistance>["measure"]>;

/** The cost is the limiting face of the cheapest connected path. */
interface IReach {
  readonly face: number;
  readonly cost: Distance;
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
  const query = prepareMeshDistance(sheet.indices, positions, x, y, z);
  const start: Distance = {
    face: from, distance: 0, low: 0, high: 0,
    witness: { residual: 0n, denominator: 1n, divisor: 1n, s: 0n, t: 0n },
  };
  const queue: IReach[] = [{ face: from, cost: start }];
  const costs = new Map<number, Distance>([[from, start]]);
  const reached: IReach[] = [];
  function before(a: IReach, b: IReach): boolean {
    const order = a.cost === b.cost ? 0 : query.compare(a.cost, b.cost);
    return order < 0 || (order === 0 && a.face < b.face);
  }
  return {
    includes(face: number, radius: number): boolean {
      while (!costs.has(face) && queue.length && query.within(queue[0]!.cost, radius)) expand();
      const cost = costs.get(face);
      return cost !== undefined && query.within(cost, radius);
    },
    within(radius: number): readonly number[] {
      while (queue.length && query.within(queue[0]!.cost, radius)) expand();
      const faces: number[] = [];
      for (const entry of reached) {
        if (!query.within(entry.cost, radius)) break;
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
        const distance = query.measure(face);
        const cost = current.cost === start || query.compare(distance, current.cost) > 0 ? distance : current.cost;
        costs.set(face, cost);
        pushBinaryMinHeap(queue, { face, cost }, before);
      }
    }
  }
}
