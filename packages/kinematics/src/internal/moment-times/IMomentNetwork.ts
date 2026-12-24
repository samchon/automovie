import type { IMomentRow } from "./IMomentRow";

/** Moments with the bounds between them, as one solve reads them. */
export interface IMomentNetwork {
  /** Its bounds and wishes. */
  readonly rows: readonly IMomentRow[];

  /** Second of each moment that is decided, `null` for one to be found. */
  readonly seconds: readonly (number | null)[];

  /** Which moments take no part. */
  readonly never: readonly boolean[];

  /** Second before which no moment to be found may lie. */
  readonly floor: number;

  /** Moments that stated seconds put before the floor. It asks nothing of them. */
  readonly early: ReadonlySet<number>;

  /** Whether an earlier solve has proved that the decided seconds lie in the staging. */
  readonly proved: boolean;

  /** Seconds within which two times are one. */
  readonly tolerance: number;

  /** Seconds by which one bound may be short. */
  readonly slack: number;
}
