/** Frame the drawn objects and marks one path pattern selects. */
export interface IAutoMovieInspectionFocusPattern {
  /** Select path-pattern framing or the bounds of flagged marks. */
  type: "pattern";
  /** Inspection path pattern selecting the objects/marks to frame. */
  pattern: string;
}
