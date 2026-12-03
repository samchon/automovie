/** Why the current capture can supply only its estimated sampling clock. */
export interface IAutoMovieCaptureVideoSourceUnavailable {
  /** The extraction did not supply a complete exact clock. */
  readonly success: false;

  /** The first refused stream or frame-clock condition. */
  readonly reason: string;
}
