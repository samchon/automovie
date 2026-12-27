import type { IAutoMovieTolerance } from "@automovie/interface";

import type { IFirstTouch } from "./IFirstTouch";
import type { IOpenCrossing } from "./IOpenCrossing";

/**
 * Go back from a second at which two things overlap to the one at which they came together.
 *
 * Search backwards over the movement's cuts, keeping exact zeroes and the first open side of
 * the bracket. The distance tolerance limits the error of a touch, not what counts as a gap.
 * Start at the time resolution. On reaching the coarse grid, read each remaining cell at its centre.
 * Without a bound on the motion, samples alone cannot rule out an unobserved separation.
 *
 * @param props.gapAt Metres between both, negative for an overlap, or `null` where nobody can tell.
 * @param props.from A second at which they overlap.
 * @param props.low The least second that counts.
 * @returns The two seconds around it where they jump from apart to overlapping, and `null` where a
 *   distance is unknown.
 */
export function findFirstTouch(props: {
  readonly gapAt: (second: number) => number | null;
  readonly from: number;
  readonly low: number;
  /** Interior curve boundaries in rising order. */
  readonly cuts?: readonly number[];
  /** The measured distance at the overlapping end. */
  readonly gap?: number;
  readonly tolerance: Pick<IAutoMovieTolerance, "time" | "distance">;
}): IFirstTouch | IOpenCrossing | null {
  const { gapAt, from, low, tolerance: { time, distance } } = props;
  const most: number = Math.max(time, (from - low) / PARTS);
  let at: number = from;
  let overlaps: number = from;
  let overlapsGap: number | null = props.gap ?? null;
  let zero: number | undefined;
  let index: number = (props.cuts?.length ?? 0) - 1;
  let step: number = time;
  let cell: number = 0;
  for (;;) {
    let next: number;
    // Probe one time tolerance first, even on spans shorter than the grid.
    // A rounded-away step must reach the preceding explicit cut.
    if (at === from || step < most) {
      next = Math.max(low, at - step);
      step = Math.min(most, step * 2);
    } else {
      // Index the remaining probes from one origin to avoid accumulating drift.
      while (cell < PARTS && from - (cell + 0.5) * most >= at) ++cell;
      next = Math.max(low, from - (cell + 0.5) * most);
    }
    if (next >= at) next = low;
    if (props.cuts) {
      while (index >= 0 && props.cuts[index]! >= at) --index;
      if (index >= 0) next = Math.max(next, props.cuts[index]!);
    }
    at = next;
    const gap: number | null = gapAt(at);
    if (gap === null) return null;
    if (gap > 0)
      return zero === undefined ? halve(at, overlaps, gap, overlapsGap) : { second: zero, isOpen: false };
    if (at === low) return { second: low, isOpen: true };
    if (gap === 0) zero = at;
    else {
      zero = undefined;
      overlaps = at;
      overlapsGap = gap;
    }
  }

  function halve(
    apart: number,
    together: number,
    gap: number,
    togetherGap: number | null,
  ): IFirstTouch | IOpenCrossing | null {
    let [left, right, open]: [number, number, number] = [apart, together, gap];
    let closed: number | null = togetherGap;
    // A positive gap at a turn belongs to the preceding velocity on the left.
    // Use the closing piece itself for the incoming velocity of this impact.
    const atCut: boolean = props.cuts?.[index] === apart;
    const span: number = Math.max(time, together - apart);
    const ratio: number = span / time;
    let needed: number = 1;
    for (let p: number = 2; p < ratio && needed < HALVINGS; p *= 2) ++needed;
    const maxHalvings: number = Math.min(HALVINGS, needed + 8);
    let prevSpread: number | null = null;
    let stalled: number = 0;
    for (
      let count: number = 0;
      count < maxHalvings &&
        (right - left > time ||
        open > distance ||
        (atCut &&
        left === apart));
      ++count
    ) {
      // Once bracket width is within time tolerance, use a safeguarded secant step when
      // closing speed is high (open > distance) and abort promptly on jump discontinuities.
      const narrow: boolean = right - left <= time;
      const share: number = narrow && closed !== null && open - closed > 0
        ? Math.min(0.95, Math.max(0.05, open / (open - closed)))
        : 0.5;
      const middle: number = left + (right - left) * share;
      if (middle <= left || middle >= right) break;
      const between: number | null = gapAt(middle);
      if (between === null) return null;
      if (between === 0) return { second: middle, isOpen: false };
      if (between > 0) [left, open] = [middle, between];
      else [right, closed] = [middle, between];
      if (narrow && open > distance && closed !== null) {
        const spread: number = open - closed;
        if (prevSpread !== null && spread >= 0.9 * prevSpread) {
          if (++stalled >= 2) break;
        } else stalled = 0;
        prevSpread = spread;
      }
    }
    const crossing: IOpenCrossing = { apart: left, overlaps: right, gap: open };
    if (right - left > time || open > distance) return crossing;
    if (!atCut || left !== apart)
      return { second: left, isOpen: false, through: right };
    // The gap closes at the boundary itself. Only the end of the bracket lies on the closing piece.
    return closed === null || -closed > distance
      ? crossing
      : { second: right, isOpen: false };
  }
}

/** Parts of the time before an overlap of which each is looked at once at least. */
const PARTS: number = 16;

/** Hard cap on bisection iterations so steep crossings converge without chasing float ulps. */
const HALVINGS: number = 24;
