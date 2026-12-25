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
  for (let step: number = time;; step = Math.min(2 * step, most)) {
    at = Math.max(low, at - step);
    const gap: number | null = gapAt(at);
    if (gap === null) return null;
    if (gap > distance) return halve(at, overlaps, gap);
    if (at === low) return { second: low, isOpen: true };
    if (gap < 0) overlaps = at;
  }

  function halve(apart: number, together: number, gap: number): IFirst | null {
    let [left, right, open]: [number, number, number] = [apart, together, gap];
    for (
      let count: number = 0;
      count < HALVINGS && (right - left > time ||
      open > distance);
      ++count
    ) {
      const middle: number = (left + right) / 2;
      const between: number | null = gapAt(middle);
      if (between === null) return null;
      if (between >= 0) [left, open] = [middle, between];
      else right = middle;
    }
    return open > distance ? null : { second: left, isOpen: false };
  }
}

/** Parts of the time before an overlap of which each is looked at once at least. */
const PARTS: number = 16;

/** Halvings after which two seconds have no number between them that a double could tell apart. */
const HALVINGS: number = 60;

/** The second at which two things began to touch. */
interface IFirst {
  readonly second: number;

  /** Whether they touched from the least second on, so that nothing is known of their coming together. */
  readonly isOpen: boolean;
}
