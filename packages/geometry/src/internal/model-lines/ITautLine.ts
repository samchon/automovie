import type { ILineContact } from "./ILineContact";
import type { ILineSpan } from "./ILineSpan";

/** The path of a tight line. */
export interface ITautLine {
  /** Its length, metres. */
  readonly length: number;

  /** What it is made of, in order. */
  readonly pieces: readonly (ILineSpan | ILineContact)[];
}
