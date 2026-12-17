import { popBinaryMinHeap } from "../priority-queue/popBinaryMinHeap";
import { pushBinaryMinHeap } from "../priority-queue/pushBinaryMinHeap";
import type { ISoftTetherEdge } from "./ISoftTetherEdge";
import type { ISoftTetherFrontierEntry } from "./ISoftTetherFrontierEntry";
import { softTetherFrontierBefore } from "./softTetherFrontierBefore";

/**
 * Multi-source Dijkstra on the rest chart, after stitching. As in Jolt's
 * CalculateClosestKinematic, ties keep the first path out of the heap.
 */
export function shortestSoftTethers(
  edges: readonly (readonly ISoftTetherEdge[])[],
  held: (particle: number) => boolean,
): { root: Int32Array; distance: Float64Array } {
  const count: number = edges.length;
  const root: Int32Array<ArrayBuffer> = new Int32Array(count).fill(-1);
  const distance: Float64Array<ArrayBuffer> = new Float64Array(count).fill(
    Infinity,
  );
  const heap: ISoftTetherFrontierEntry[] = [];
  for (let particle: number = 0; particle < count; ++particle)
    if (held(particle)) {
      root[particle] = particle;
      distance[particle] = 0;
      pushBinaryMinHeap(
        heap,
        { distance: 0, particle },
        softTetherFrontierBefore,
      );
    }
  while (heap.length !== 0) {
    const current: ISoftTetherFrontierEntry = popBinaryMinHeap(
      heap,
      softTetherFrontierBefore,
    );
    // A stale entry: the particle was reached by a shorter path after it was
    // pushed, and that path has already been relaxed.
    if (current.distance > distance[current.particle]) continue;
    for (const { other, rest } of edges[current.particle]!) {
      const next: number = current.distance + rest;
      if (next < distance[other]) {
        distance[other] = next;
        root[other] = root[current.particle];
        pushBinaryMinHeap(
          heap,
          { distance: next, particle: other },
          softTetherFrontierBefore,
        );
      }
    }
  }
  return { root, distance };
}
