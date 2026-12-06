/**
 * A limb's move into a stance: when it starts, how long it lasts, and whether
 * its hold changes.
 */
export interface IPlanHangBracedSpan {
  start: number;
  length: number;
  moves: boolean;
}
