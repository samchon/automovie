/** A place of a keyed way with its second. */
export interface IKeyedKnot {
  /** Parameter. */
  readonly at: number;

  /** Seconds since the begin of the way. */
  readonly second: number;

  /** Change of the parameter per second there, or `null` when it is free. */
  readonly rate: number | null;
}
