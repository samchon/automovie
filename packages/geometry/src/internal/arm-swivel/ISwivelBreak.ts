/**
 * A swivel where a joint's admission may change, degrees, or a sector around
 * one that its limit does not resolve. A sector may lie on a later turn.
 */
export interface ISwivelBreak {
  /** The swivel, or the sector's start. */
  readonly from: number;

  /** The same swivel, or the sector's end. */
  readonly to: number;

  /** How far the excess may lie from the tolerance in the sector; 0 at a root. */
  readonly bound: number | null;
}
