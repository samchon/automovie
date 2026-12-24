/** Semi-axis of an ellipse with a measured perimeter and known proportions. */
export interface IAutoMovieModelEllipseRadius<
  Dimension extends string = string,
> {
  readonly type: "ellipse-radius";
  /** Positive perimeter in metres. */
  readonly girth: Dimension;
  /** Positive transverse and longitudinal weights in the same unit. */
  readonly across: Dimension;
  readonly along: Dimension;
  /** Semi-axis to report in metres. */
  readonly axis: "across" | "along";
}
