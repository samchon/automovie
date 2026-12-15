/** The host cannot prepare: no usable bundler or preparation entry. */
export interface IHumanSkinPrepareBuildFailure {
  /** Discriminates a preparation that never started. */
  success: false;

  /** Distinguishes a capability gap from a failed preparation. */
  type: "build";

  /** What the bundler or loader reported. */
  message: string;
}
