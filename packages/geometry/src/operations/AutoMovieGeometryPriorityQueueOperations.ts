import type { IBinaryMinHeap as internalIBinaryMinHeap } from "../internal/priority-queue/IBinaryMinHeap";
import { createBinaryMinHeap as internalCreateBinaryMinHeap } from "../internal/priority-queue/createBinaryMinHeap";

/** Shared priority queue operations. */
export namespace AutoMovieGeometryPriorityQueueOperations {
  export const createBinaryMinHeap = internalCreateBinaryMinHeap;
  export type IBinaryMinHeap<T> = internalIBinaryMinHeap<T>;
}
