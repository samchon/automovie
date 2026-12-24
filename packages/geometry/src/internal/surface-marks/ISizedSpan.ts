import type { ISpan } from "./ISpan";

/** A box in which a surface is divided to one size. */
export interface ISizedSpan extends ISpan {
  /** Greatest edge in it, metres. */
  readonly size: number;
}
