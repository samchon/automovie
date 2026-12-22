/**
 * How a character carries their body, as a lean added to whatever they do.
 *
 * Each value is in clinical degrees, added to the pose an action asks for. Every
 * contact, grip and target of the action still holds, and the body stays inside
 * its joint ranges and its balance, so a reach or a load may leave less of the
 * lean than is asked. A group left out adds nothing. A name such as dejected or
 * confident is a choice of these values.
 */
export interface IAutoMovieMotionHumanPosturalMood {
  /** Forward tilt of the pelvis; negative tucks it under. */
  readonly pelvis?: number;

  /** Forward bend of the lower back; negative hollows it. */
  readonly lumbar?: number;

  /** Forward bend of the chest and upper back; negative opens the chest. */
  readonly thorax?: number;

  /** Forward travel of both shoulders; negative draws them back. */
  readonly shoulderProtraction?: number;

  /** Rise of both shoulders; negative lets them drop. */
  readonly shoulderElevation?: number;

  /** Forward bend of the neck; negative draws it back. */
  readonly neck?: number;

  /** Downward pitch of the head on the neck; negative lifts the chin. */
  readonly head?: number;

  /** Bend of both elbows at rest; negative straightens them. */
  readonly elbow?: number;

  /**
   * Seconds over which the carriage comes in from the start of the time it is
   * worn. Absent: it is there from that start, except that a layer's window
   * fades it as `IAutoMovieMotionHumanLayer.IWindowTiming` says.
   *
   * @exclusiveMinimum 0
   */
  readonly blend?: number;
}
