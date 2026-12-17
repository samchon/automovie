import type { IGarmentPlane } from "./IGarmentPlane";

/** Nonzero material weights on one support plane, indexed by packed XYZ offset. */
export interface IGarmentContactRow {
  readonly index: number;
  readonly plane: IGarmentPlane;
  readonly terms: { i: number; weight: number }[];
}
