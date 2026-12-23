/**
 * How a character carries their body, as a lean added to whatever they do.
 *
 * Each angle is in clinical degrees, added to the pose an action asks for. Every
 * contact, grip and target of the action still holds, and the body stays inside
 * its joint ranges and its balance, so a reach or a load may leave less of the
 * lean than is asked. A group left out adds nothing. A name such as dejected or
 * confident is a choice of these values.
 *
 * `stanceWidth`, `cadence` and `facialTension` are no angles. Each fills what an
 * action leaves open, and a value that the action states itself wins.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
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
   * How far apart the feet land, as a multiple of the sideways distance they
   * would otherwise have. It widens or narrows a walk without a width of its own
   * and every step to no stated place. A foot that already stands is not moved.
   * Absent: 1.
   *
   * @minimum 0.85
   * @maximum 1.25
   */
  readonly stanceWidth?: number;

  /**
   * How often the feet step, as a multiple of the frequency the pace of a route
   * would otherwise give. The speed stays, so the steps get shorter as they get
   * more frequent. A route that states its steps, its stride or its beat keeps
   * them. Absent: 1.
   *
   * @exclusiveMinimum 0
   */
  readonly cadence?: number;

  /**
   * How tense the resting face is: the least activation of the muscles that
   * tighten the lids and press the lips together, action units 7 and 24 of the
   * Facial Action Coding System. An expression that moves the same muscles
   * replaces it, and speech frees the lips. Absent: 0.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly facialTension?: number;

  /**
   * Seconds over which the carriage comes in from the start of the time it is
   * worn. Absent: it is there from that start, except that a layer's window
   * fades it as `IAutoMovieMotionHumanLayer.IWindowTiming` says.
   *
   * @exclusiveMinimum 0
   */
  readonly blend?: number;
}
