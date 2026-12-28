/** Exclusive film-frame span used for per-frame sound levels. */
export interface ISoundLineFrames {
  /** Inclusive first frame. */
  startFrame: number;
  /** Exclusive frame after the span. */
  endFrame: number;
}
