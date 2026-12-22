/** Beats published by an entity's events, such as a drummer's strokes. */
export interface IAutoMovieMotionHumanPhasesCueTrack {
  /** The variant's tag. */
  type: "cues";

  /** The entity whose events are the beats. */
  entity: string;

  /** The event's name; `beat` when absent. */
  event?: string;

  /**
   * Whether each event is a beat as it falls, or the beats are evened out. Each
   * event is a beat as it falls when absent.
   */
  mode?: "exact" | "regularized";
}
