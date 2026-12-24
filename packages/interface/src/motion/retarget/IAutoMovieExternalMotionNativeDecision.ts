/** A take plays on the model with which it came. Every node keeps its own name there. */
export interface IAutoMovieExternalMotionNativeDecision {
  /** Mode discriminator. */
  mode: "native";

  /** Inspected take id such as `clip_0`. */
  take: string;
}
