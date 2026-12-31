import type { IClosure } from "./IClosure";

/**
 * Bound how far a loop opens on the straight way between two rows, metres.
 *
 * The loop is read at the three quarters of the way and is closed at both rows. Between two such
 * places it opens no farther than the wider of the two readings and `bow` together.
 *
 * @param miss How far the loop is open.
 * @param from The row at which the way starts.
 * @param to The row at which it ends.
 * @param bow The farthest that `miss` leaves a straight line between two neighbouring quarters.
 * @param met The rounding of a reading, which also bounds what a row leaves open.
 */
export function closureOpening(
  miss: IClosure["miss"],
  [from, start]: IClosure.Row,
  [to, end]: IClosure.Row,
  bow: number,
  met: number,
): number {
  let widest: number = 0;
  for (const part of QUARTERS)
    widest = Math.max(widest, Math.abs(miss(from + part * (to - from), start + part * (end - start))));
  return (widest + met + bow) * OUTWARD;
}

/** Shares of the way at which the loop is read. */
const QUARTERS: readonly number[] = [0.5, 0.25, 0.75];

/** Widens the bound by more than the few hundred roundings behind it. */
const OUTWARD: number = 1 + 1 / 1_099_511_627_776;
