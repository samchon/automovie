import type { ISkirtPlane } from "./ISkirtPlane";

/** Nonzero material weights on one support plane, indexed by packed XYZ offset. */
export interface ISkirtContactRow {
  readonly plane: ISkirtPlane;
  readonly terms: { i: number; weight: number }[];
}
