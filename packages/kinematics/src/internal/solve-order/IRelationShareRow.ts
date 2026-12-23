import type { IRelationShare } from "./IRelationShare";

/** Who leads in one relation. */
export interface IRelationShareRow {
  /** Number of the relation. */
  readonly relation: number;

  /** Share of `a` in the place of `b`, or `null` when this relation places neither side. */
  readonly share: IRelationShare | null;
}
