/*
 * One key on a scene-authored link track.
 */
/**
 * Hinge travel at a track-local instant.
 */
export interface IWithHumanStagePropLinkKey {
  /**
   * Seconds after the track begins.
   */
  time: number;
  /**
   * Hinge travel in degrees.
   */
  degrees: number;
}
