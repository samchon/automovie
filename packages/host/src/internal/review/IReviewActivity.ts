/** What the rules of a review need to know about a way of observing a film. */
export interface IReviewActivity {
  /** Whether it judges one frame, or an interval played through. */
  readonly span: "frame" | "interval";
}
