/** The other semi-axis of an ellipse with a known perimeter and X semi-axis. */
export interface IAutoMovieModelEllipseComplement<
  Dimension extends string = string,
> {
  readonly type: "ellipse-complement";
  /** Full perimeter in metres. Must exceed four times the X semi-axis. */
  readonly perimeter: Dimension;
  /** Positive X semi-axis in metres. The result is the positive Y semi-axis in metres. */
  readonly x: Dimension;
}
