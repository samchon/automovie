/** A named point of a prop, as the prop's profile declares it. */
export interface IAutoMovieMotionTargetProp {
  /** Discriminator. */
  kind: "prop";
  /** The prop subject's id. */
  subject: string;
  /** The prop's named point. */
  point: string;
}
