import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentRow } from "./IMomentRow";
import type { IMomentState } from "./IMomentState";
import { heldEdges } from "./heldEdges";
import { relaxMoments } from "./relaxMoments";

/**
 * The second of each moment when all come as early as the bounds let them.
 *
 * Every set begins where its first member stands at the floor, and the bounds raise it
 * from there. The result is the smallest answer, and there is one.
 *
 * @param floor Second before which no moment to be found may lie.
 */
export function earliestMoments(
  rows: readonly IMomentRow[],
  state: IMomentState,
  floor: number,
  slack: number,
): Float64Array {
  const { set, shift, times }: IMomentState = state;
  const early: Float64Array = new Float64Array(times.length).fill(-Infinity);
  set.forEach((owner: number, moment: number): void => {
    early[owner] = Math.max(early[owner]!, floor - shift[moment]!);
  });
  early[0] = 0;
  const edges: readonly IMomentEdge[] = heldEdges(rows, [], floor, state);
  if (edges.length > 0) {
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
    if (active.length < times.length) {
      const localEarly: Float64Array = Float64Array.from(
        active,
        (index: number): number => early[index]!,
      );
      const leaving: IMomentEdge[][] = Array.from(localEarly, (): IMomentEdge[] => []);
      for (const edge of edges) {
        const from: number = dense[edge.from]!;
        const to: number = dense[edge.to]!;
        leaving[from]!.push({ ...edge, from, to });
      }
      relaxMoments(leaving, 0, localEarly, slack);
      for (let i: number = 0; i < active.length; ++i) early[active[i]!] = localEarly[i]!;
    } else {
      const leaving: IMomentEdge[][] = Array.from(times, (): IMomentEdge[] => []);
      for (const edge of edges) leaving[edge.from]!.push(edge);
      relaxMoments(leaving, 0, early, slack);
    }
  }
  return shift.map((after: number, moment: number): number =>
    set[moment] === 0 ? after : early[set[moment]!]! + after,
  );
}
