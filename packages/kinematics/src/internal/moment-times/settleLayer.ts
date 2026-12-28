import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentRow } from "./IMomentRow";
import type { IMomentState } from "./IMomentState";
import { heldEdges } from "./heldEdges";
import { joinMoments } from "./joinMoments";
import { momentBlocks } from "./momentBlocks";
import { settleBlock } from "./settleBlock";
import { wishEdges } from "./wishEdges";

/**
 * Meet the wishes of one layer: the greatest miss in proportion is least, then the next
 * greatest, and so on.
 *
 * Each round finds the least greatest miss of every block and joins what cannot do
 * better. A block with an open wish joins two sets at least, so the rounds end.
 *
 * @param wishes Rows of the layer.
 * @param rows All rows with their bounds as they gave way.
 * @param late Moments that need the floor as a bound.
 * @param floor Second before which no moment to be found may lie.
 * @param start Times that meet every bound.
 * @returns The moments with every wish of the layer decided, or `null` when the seconds
 *   are too large to be told apart within the slack.
 * @reference L. Khatib, P. Morris, R. Morris, K. B. Venable, "Tractable Pareto Optimization of Temporal Preferences", IJCAI 2003, 1289-1294, algorithm WLO+: find the least greatest violation, freeze what cannot do better, repeat with the rest. Departure: a miss counts in proportion to its wish, and rings with a sum of 0 tell what cannot do better.
 */
export function settleLayer(
  wishes: readonly IMomentRow[],
  rows: readonly IMomentRow[],
  late: readonly number[],
  floor: number,
  start: IMomentState,
  slack: number,
): IMomentState | null {
  let state: IMomentState = start;
  let activeRows: readonly IMomentRow[] = rows;
  let open: readonly IMomentRow[] = wishes;
  for (;;) {
    const { set, times }: IMomentState = state;
    open = open.filter(
      ({ from, to }: IMomentRow): boolean => set[from] !== set[to],
    );
    if (open.length === 0) return state;
    activeRows = activeRows.filter(
      ({ from, to }: IMomentRow): boolean => set[from] !== set[to],
    );
    const edges: IMomentEdge[] = [
      ...heldEdges(activeRows, late, floor, state),
      ...wishEdges(open, state),
    ];
    const after: Float64Array = times.slice();
    const links: (readonly [number, number])[] = [];
    for (const block of momentBlocks(times.length, edges)) {
      const joined: readonly (readonly [number, number])[] | null = settleBlock(
        block,
        edges,
        times,
        after,
        slack,
      );
      if (joined === null) return null;
      links.push(...joined);
    }
    state = joinMoments(state, after, links);
  }
}
