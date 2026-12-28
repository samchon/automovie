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
      return zero === undefined ? close(at, overlaps, gap, overlapsGap) : { second: zero, isOpen: false };
    if (at === low) return { second: low, isOpen: true };
    if (gap === 0) zero = at;
    else {
      zero = undefined;
      overlaps = at;
      overlapsGap = gap;
    }
  }

  /**
   * Close the bracket around the crossing.
   *
   * While it is wider than the time tolerance, each probe lies where the signed gaps foretell the crossing, a
   * quarter of that tolerance towards the end that did not move last, so that two probes close a bracket around a
   * foretold crossing. An end that stays twice counts half as much, as in the Illinois rule. Where three probes have
   * not halved the bracket, the next one does, so four probes at most take the place of one halving.
   */
  function close(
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
    let [openWeight, closedWeight]: [number, number] = [1, 1];
    let moved: "left" | "right" | null = null;
    /** Widths before each of the last three probes, the earliest one first. */
    let widths: readonly number[] = [Infinity, Infinity, Infinity];
    let narrowed: number = 0;
    let prevSpread: number | null = null;
    let stalled: number = 0;
    while (
      narrowed < NARROWED &&
        (right - left > time ||
        open > distance ||
        (atCut &&
        left === apart))
    ) {
      const width: number = right - left;
      const narrow: boolean = width <= time;
      if (narrow) ++narrowed;
      const isSlow: boolean = width > widths[0]! / 2;
      widths = [...widths.slice(1), width];
      let share: number = 0.5;
      if (closed !== null && open - closed > 0) {
        // Once bracket width is within time tolerance, use a safeguarded secant step when
        // closing speed is high (open > distance) and abort promptly on jump discontinuities.
        if (narrow)
          share = Math.min(0.95, Math.max(0.05, open / (open - closed)));
        else if (!isSlow) {
          const beside: number = time / width / 4;
          const foretold: number = (openWeight * open) / (openWeight * open - closedWeight * closed);
          share = Math.min(
            1 - beside,
            Math.max(beside, foretold + (moved === "left" ? beside : moved === "right" ? -beside : 0)),
          );
        }
      }
      const middle: number = left + width * share;
      if (middle <= left || middle >= right) break;
      const between: number | null = gapAt(middle);
      if (between === null) return null;
      if (between === 0) return { second: middle, isOpen: false };
      if (between > 0) {
        [left, open, openWeight] = [middle, between, 1];
        if (moved === "left") closedWeight /= 2;
        moved = "left";
      } else {
        [right, closed, closedWeight] = [middle, between, 1];
        if (moved === "right") openWeight /= 2;
        moved = "right";
      }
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

/** Probes at most within the time tolerance, so that steep crossings converge without chasing float ulps. */
const NARROWED: number = 8;
