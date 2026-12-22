import type { IBodyFreedom } from "./IBodyFreedom";
import type { IBodyMount } from "./IBodyMount";

/** The terms on which a part of the body keeps its place, beside the place itself. */
export interface IBodyTerms {
  /** How the place may give, applied in order. */
  readonly free: readonly IBodyFreedom[];
  /** Metres that the end joint may be from the root joint of the limb, null for its whole length. */
  readonly span: number | null;
  /** What carries the place, null for the world and for what a law moves. */
  readonly on: IBodyMount | null;
}
