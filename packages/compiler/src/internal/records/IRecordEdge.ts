import type { IRecord } from "./IRecord";
import type { IRoot } from "./inputs/IRoot";

/** An answer that a computation read. */
export interface IRecordEdge {
  readonly type: "record";
  readonly record: IRecord;
  readonly version: string;

  /** Number of the answer that was seen. */
  readonly serial: number;

  /** A read borrowed from the entry must never be recomputed under the caller's overlays. */
  readonly borrowed?: true;

  /** Inline declarations that the reader itself added for this call. */
  readonly inner: readonly IRoot[];
}
