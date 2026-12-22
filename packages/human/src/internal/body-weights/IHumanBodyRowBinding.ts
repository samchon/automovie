import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";

/**
 * Rows over any set of columns that a transfer fills and smooths on a skin:
 * joints for weights, template vertices for displacements.
 */
export interface IHumanBodyRowBinding extends Pick<
  IHumanBodyWeightBinding,
  "positions" | "indices" | "coincident" | "boneIndices" | "weights" | "rows"
> {
  /** The columns' names, in slot order. */
  palette: readonly (string | number)[];
}
