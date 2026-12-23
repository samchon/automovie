import type { IRelationShare } from "./IRelationShare";

/** The lead of one relation with the rule that found it. */
export interface IRelationLead {
  /** Number of the relation. */
  readonly relation: number;

  /** Number of the rule. A smaller one counts first. */
  readonly rule: number;

  /** Share of `a` in the place of `b`, or `null` when neither side leads. */
  readonly share: IRelationShare | null;
}
