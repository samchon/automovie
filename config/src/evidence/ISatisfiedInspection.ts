import type { ISatisfiedProblem } from "./ISatisfiedProblem.ts";

/** The `- satisfied:` lines found in one statement document. */
export interface ISatisfiedInspection {
  /** Number of `##` sections read. */
  sections: number;

  /** Every section that does not end with `- satisfied: true`, in source order. */
  problems: ISatisfiedProblem[];
}
