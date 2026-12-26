import type { IAutoMovieTolerance } from "@automovie/interface";

/**
 * Go back from a second at which two things overlap to the one at which they came together.
 *
 * The steps back grow from the tolerance of time to a sixteenth of the whole time. Two things that part
 * and meet again within one step count as together all the while. The second is halved out until the
 * surfaces touch within the tolerance of distance, on the side on which they do not overlap yet.
 *
 * @param props.gapAt Metres between both, negative for an overlap, or `null` where nobody can tell.
 * @param props.from A second at which they overlap.
 * @param props.low The least second that counts.
 * @returns `null` where a distance is unknown or jumps from apart to overlapping.
 */
export function findFirstTouch(props: {
  readonly gapAt: (second: number) => number | null;
  readonly from: number;
  readonly low: number;
  readonly tolerance: Pick<IAutoMovieTolerance, "time" | "distance">;
}): IFirst | null {
  const { gapAt, from, low, tolerance: { time, distance } } = props;
  const most: number = Math.max(time, (from - low) / PARTS);
  let at: number = from;
  let overlaps: number = from;
  let overlapsGap: number | null = null;
  for (let step: number = time;; step = Math.min(2 * step, most)) {
    const next: number = Math.max(low, at - step);
    at = next < at ? next : low;
    const gap: number | null = gapAt(at);
    if (gap === null) return null;
    if (gap > distance) return halve(at, overlaps, gap, overlapsGap);
    if (at === low) return { second: low, isOpen: true };
    if (gap < 0) {
      overlaps = at;
      overlapsGap = gap;
    }
  }

  function halve(
    apart: number,
    together: number,
    gap: number,
    togetherGap: number | null,
  ): IFirst | null {
    let [left, right, open]: [number, number, number] = [apart, together, gap];
    let closed: number | null = togetherGap;
    const span: number = Math.max(time, together - apart);
    const ratio: number = span / time;
    let needed: number = 1;
    for (let p: number = 2; p < ratio && needed < HALVINGS; p *= 2) ++needed;
    const maxHalvings: number = Math.min(HALVINGS, needed + 8);
    let prevSpread: number | null = null;
    let stalled: number = 0;
    for (
      let count: number = 0;
      count < maxHalvings && (right - left > time || open > distance);
      ++count
    ) {
      // Once bracket width is within time tolerance, use a safeguarded secant step when
      // closing speed is high (open > distance) and abort promptly on jump discontinuities.
      const narrow: boolean = right - left <= time;
      const share: number = narrow && closed !== null && open - closed > 0
        ? Math.min(0.95, Math.max(0.05, open / (open - closed)))
        : 0.5;
      const middle: number = left + (right - left) * share;
      if (!(middle > left && middle < right)) break;
      const between: number | null = gapAt(middle);
      if (between === null) return null;
      if (between >= 0) [left, open] = [middle, between];
      else [right, closed] = [middle, between];
      if (narrow && open > distance && closed !== null) {
        const spread: number = open - closed;
        if (prevSpread !== null && spread >= 0.9 * prevSpread) {
          if (++stalled >= 2) break;
        } else stalled = 0;
        prevSpread = spread;
      }
    }
    return open > distance ? null : { second: left, isOpen: false };
  }
}

/** Parts of the time before an overlap of which each is looked at once at least. */
const PARTS: number = 16;

/** Hard cap on bisection iterations so steep crossings converge without chasing float ulps. */
const HALVINGS: number = 24;

/** The second at which two things began to touch. */
interface IFirst {
  readonly second: number;

  /** Whether they touched from the least second on, so that nothing is known of their coming together. */
  readonly isOpen: boolean;
}
