import type { IGarmentPair } from "./IGarmentPair";

/** Broad phase over one cloth and its still skin, in shared packed storage. */
export interface IGarmentContacts {
  /** Cloth particles first, then the skin's vertices. */
  readonly positions: Float64Array;
  /** Displacements in the same order, zero on the skin. */
  readonly steps: Float64Array;
  /** Active pairs at `positions`. */
  readonly collect: () => IGarmentPair[];
  /** Largest part of `steps`, up to the limit, that keeps every offset. */
  readonly advance: (limit: number) => number;
}
