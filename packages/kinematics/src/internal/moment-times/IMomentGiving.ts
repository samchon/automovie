import type { IMomentRing } from "./IMomentRing";

/** The least giving at which a network of bounds holds. */
export interface IMomentGiving {
  /** The least giving, infinite when a ring cannot give way at all. */
  readonly giving: number;

  /** The ring that decides it, `null` when nothing has to give way. */
  readonly ring: IMomentRing | null;

  /** Whether the seconds are small enough to be told apart within the slack. */
  readonly fine: boolean;
}
