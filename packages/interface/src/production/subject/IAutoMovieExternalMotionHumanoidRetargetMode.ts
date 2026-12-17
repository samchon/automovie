/** Explicit humanoid retargeting of external motion. */
export interface IAutoMovieExternalMotionHumanoidRetargetMode {
  /** Humanoid-retarget adoption discriminator. */
  kind: "humanoid-retarget";

  /**
   * Explicit finite positive root-translation scale.
   *
   * @exclusiveMinimum 0
   */
  translationScale: number;
}
