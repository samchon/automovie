/** Native external motion use without skeletal retargeting. */
export interface IAutoMovieExternalMotionNativeMode {
  /** Native adoption discriminator. */
  kind: "native";

  /** Omit the root-translation scale; native use keeps source translation. */
  translationScale?: never;
}
