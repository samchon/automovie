import type { IBodyFreedom } from "./IBodyFreedom";

/** The terms on which a limb keeps its goal, beside the place itself. */
export interface IBodyTerms {
  /** How the place may give, applied in order. */
  readonly free: readonly IBodyFreedom[];
  /** Metres that the end joint may be from the root joint of the limb, null for its whole length. */
  readonly span: number | null;
}
