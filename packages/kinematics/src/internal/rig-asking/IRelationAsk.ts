import type { IRelationPair } from "./IRelationPair";

/** One relation in the form in which it is proven. */
export interface IRelationAsk {
  readonly id: string;
  readonly tolerance: number;
  readonly pairs: readonly IRelationPair[];
  /** What is missing for a test, or `null` when it can be tested. */
  readonly missing: string | null;
}
