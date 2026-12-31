import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentRow } from "./IMomentRow";
import type { IMomentState } from "./IMomentState";
import { heldEdges } from "./heldEdges";
import { relaxAcyclicMoments } from "./relaxAcyclicMoments";
import { relaxMoments } from "./relaxMoments";

/**
 * The second of each moment when all come as early as the bounds let them.
 *
 * Every set begins where its first member stands at the floor, and the bounds raise it
 * from there. The result is the smallest answer, and there is one.
 *
 * On finite acyclic held-edge graphs, topological relaxation settles all active owners in
 * one O(V + E) pass; any paired reverse edge, residual cycle, opposite-signed zero tie,
 * nonfinite bound, or movement of fixed owner 0 falls back to `relaxMoments` from the
 * untouched initial floors.
 *
 * @param floor Second before which no moment to be found may lie.
 */
export function earliestMoments(
  rows: readonly IMomentRow[],
  state: IMomentState,
  floor: number,
  slack: number,
  stats?: { dag: boolean; visited: number; relaxed: number },
): Float64Array {
  const { set, shift, times }: IMomentState = state;
  const early: Float64Array = new Float64Array(times.length).fill(-Infinity);
  set.forEach((owner: number, moment: number): void => {
    early[owner] = Math.max(early[owner]!, floor - shift[moment]!);
  });
  early[0] = 0;
  const edges: readonly IMomentEdge[] = heldEdges(rows, [], floor, state);
  if (edges.length === 1) {
    const only: IMomentEdge = edges[0]!;
    const second: number = early[only.from]! + only.least;
    const current: number = early[only.to]!;
    // A moment without a floor or a sum past the largest number needs the general relaxation.
    if (
      Math.abs(second) < Infinity &&
      !(second === 0 && current === 0 && !Object.is(second, current)) &&
      !(only.to === 0 && second > current)
    ) {
      if (second > current) early[only.to] = second;
      if (stats !== undefined) {
        stats.dag = true;
        stats.visited = 2;
        stats.relaxed = 1;
      }
    } else {
      const leaving: IMomentEdge[][] = Array.from(times, (): IMomentEdge[] => []);
      leaving[only.from]!.push(only);
      relaxMoments(leaving, 0, early, slack);
    }
  } else if (edges.length > 1) {
    const seen: Uint8Array = new Uint8Array(times.length);
    for (const edge of edges) {
      seen[edge.from] = 1;
      seen[edge.to] = 1;
    }
    const active: number[] = [];
    const dense: Int32Array = new Int32Array(times.length).fill(-1);
    for (let i: number = 0; i < times.length; ++i) {
      if (seen[i] === 0) continue;
      dense[i] = active.length;
      active.push(i);
    }
    const compact: boolean = active.length < times.length;
    const target: Float64Array = compact
      ? Float64Array.from(active, (index: number): number => early[index]!)
      : early;
    const leaving: IMomentEdge[][] = Array.from(target, (): IMomentEdge[] => []);
    const indegree: Int32Array = new Int32Array(target.length);
    let pairedReverse: boolean = false;
    for (const edge of edges) {
      const from: number = compact ? dense[edge.from]! : edge.from;
      const to: number = compact ? dense[edge.to]! : edge.to;
      if (!pairedReverse) {
        const rev: readonly IMomentEdge[] = leaving[to]!;
        if (rev.length > 0 && rev.length <= 4) {
          for (let i: number = 0; i < rev.length; ++i) {
            if (rev[i]!.to === from) {
              pairedReverse = true;
              break;
            }
          }
        }
      }
      leaving[from]!.push(compact ? { ...edge, from, to } : edge);
      indegree[to] = indegree[to]! + 1;
    }
    const zeroIndex: number = compact ? dense[0]! : 0;
    const settled: boolean =
      !pairedReverse &&
      relaxAcyclicMoments(leaving, indegree, target, zeroIndex, stats);
    if (!settled) {
      relaxMoments(leaving, 0, target, slack);
    }
    if (compact) {
      for (let i: number = 0; i < active.length; ++i)
        early[active[i]!] = target[i]!;
    }
  }
  return shift.map((after: number, moment: number): number =>
    set[moment] === 0 ? after : early[set[moment]!]! + after,
  );
}
