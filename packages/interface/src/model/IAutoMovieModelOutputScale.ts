/** The size of a part along one of its axes, a factor that is 1 at rest. */
export interface IAutoMovieModelOutputScale {
  /** The variant. */
  type: "scale";

  /** Id of the part. */
  part: string;

  /** The axis of the part's own frame, through the origin of that frame. */
  axis: "x" | "y" | "z";
}
