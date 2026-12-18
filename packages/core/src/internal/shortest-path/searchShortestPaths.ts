import type { IIndexMinHeap } from "../priority-queue/IIndexMinHeap";
import { createIndexMinHeap } from "../priority-queue/createIndexMinHeap";
import type { IShortestPathSearchProps } from "./IShortestPathSearchProps";

/**
 * Measure every node's shortest path from its nearest source by Dijkstra's
 * algorithm.
 *
 * Equal lengths leave the queue by ascending node index, and the first path out
 * keeps the node. A node no path reaches within the limit reads Infinity. No
 * object is made per path.
 *
 * Dijkstra 1959, A note on two problems in connexion with graphs.
 */
export function searchShortestPaths(
  props: IShortestPathSearchProps,
): Float64Array<ArrayBuffer> {
  const { edges, reached, settled }: IShortestPathSearchProps = props;
  const limit: number = props.limit ?? Infinity;
  const distances: Float64Array<ArrayBuffer> = (
    props.distances ?? new Float64Array(props.count)
  ).fill(Infinity);
  const open: IIndexMinHeap = createIndexMinHeap();
  for (const source of props.sources)
    if (source.distance < distances[source.node]!) {
      distances[source.node] = source.distance;
      open.push(source.distance, source.node);
    }
  let from: number = -1;
  let before: number = 0;
  function offer(other: number, length: number): void {
    const distance: number = before + length;
    if (distance < limit && distance < distances[other]!) {
      distances[other] = distance;
      reached?.(other, from);
      open.push(distance, other);
    }
  }
  while (open.size() > 0) {
    before = open.key();
    from = open.pop();

    // A shorter path reached the node after this one was queued, and that
    // path has already been followed.
    if (before > distances[from]!) continue;
    settled?.(from);
    edges(from, offer);
  }
  return distances;
}
