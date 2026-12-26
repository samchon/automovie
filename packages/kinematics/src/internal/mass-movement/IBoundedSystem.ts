import type { IBoundedValues } from "./IBoundedValues";

/** Entries in declaration order for a new sparse pattern. */
export interface IBoundedSystem extends IBoundedValues {
  readonly entryCount: number;
  readonly entryRows: Int32Array;
  readonly entryCols: Int32Array;
  readonly entryVals: Float64Array;
}
