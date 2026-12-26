import type { IKeptGap } from "./IKeptGap";

/** A known pair with the breach that was read of it. */
export interface IBreach extends IKeptGap {
  /** Least distance that was read, metres. */
  readonly least: number;
}
