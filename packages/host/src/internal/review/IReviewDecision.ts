/** What the rules of a check need to know about a reviewer's decision. */
export interface IReviewDecision {
  /** Whether a check that asks for the review passes. */
  readonly passes: boolean;
}
