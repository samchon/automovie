import type { IEquineEdgeEdge } from "./IEquineEdgeEdge";

/**
 * The pitch to add to the trajectory's at a trajectory distance, degrees, positive
 * nose-down.
 * Parameter edges: The edges.
 * Returns: The reader of the root's trajectory distance, metres: the
 * correction, zero away from every edge.
 */
export function preparePitchEquineEdge(
  edges: readonly IEquineEdgeEdge[],
): (distance: number) => number {
  const rows: readonly {
    at: number;
    before: number;
    after: number;
    begin: number;
    width: number;
  }[] = edges.map((edge: IEquineEdgeEdge) => ({
    at: edge.at,
    before: edge.before,
    after: edge.after,
    begin: edge.at - edge.ahead,
    width: edge.ahead + edge.behind,
  }));
  return (distance: number): number => {
    let correction: number = 0;
    for (const row of rows) {
      const share: number = Math.min(
        1,
        Math.max(0, (distance - row.begin) / row.width),
      );
      const trajectory: number = distance < row.at ? row.before : row.after;
      correction +=
        row.before + (row.after - row.before) * share - trajectory;
    }
    return correction;
  };
}
