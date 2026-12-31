import type { IClipEnd } from "./IClipEnd";

/** An end with its place and its velocity at each sample. */
export interface ILaidEnd {
  readonly end: IClipEnd;
  readonly rows: readonly Float64Array[];
  readonly rates: readonly Float64Array[];
}
