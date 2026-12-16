/** One ordered glTF animation sampler. */
export interface IGltfAnimationSampler {
  /** Scalar seconds accessor. */
  readonly input: number;
  /** Values in the target's format. */
  readonly output: number;
  /** glTF interpolation law. */
  readonly interpolation: "STEP" | "LINEAR" | "CUBICSPLINE";
}
