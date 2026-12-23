/**
 * A gait the stepping plan runs: its speed, its step and swing, its pelvis and
 * its arms, and how it keeps time.
 *
 * Speed and step are given for any body: the speed as a Froude number, `v² / (g
 * l)` with `l` the hip height (Alexander 1984), and every length in hip
 * heights. A walk, a run and a named style of either are each one of these,
 * read by `AutoMovieMotionHumanStep.gait`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanWalkGait {
  /** Froude number, `v² / (g l)`. */
  froude: number;

  /** The longest step in hip heights for the Froude number. */
  step(froude: number): number;

  /**
   * Swing duration in step periods; each foot then stands `1 - swing / 2` of
   * the stride, and both stand `1 - swing` of each step: 0.8 gives a walk's 60
   * % stance and 40 % swing. A frail gait's longer double support is a shorter
   * swing.
   */
  swing: number;

  /**
   * Vertical oscillation lowest at mid-stance, hip heights; a walk's own when
   * absent. A gait with a flight rides its spring-mass stance's instead.
   */
  bob?: IAutoMovieMotionHumanWalkGait.IBob;

  /** Mid-swing ankle lift, hip heights. */
  lift: number;

  /**
   * The step width, the feet's side-to-side distance in stride, hip heights;
   * `walkSteps.WIDTH` (0.1) when absent. A frail gait walks wider.
   */
  width?: number;

  /**
   * The least clearance of a swinging foot's toe and heel at mid-swing, metres;
   * 15 mm when absent. A shuffling gait clears less.
   */
  toeClearance?: number;

  /**
   * The share, in (0, 1], of a hip's usable twist one step of a turn in place
   * takes; 1 when absent. A frail gait turns by shorter steps, so a half turn
   * takes more of them.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  turn?: number;

  /** Shoulder swing amplitude, elbow flexion and its swing, degrees. */
  arms: IAutoMovieMotionHumanWalkGait.IArms;

  /**
   * The trunk's forward inclination from the upright alignment, degrees, shared
   * between the pelvis and the spine by the lumbopelvic rhythm and tipped about
   * the hips.
   */
  lean: number;

  /**
   * How much of a walk's step-to-step variation in time the gait keeps, as a
   * share; 1 when absent, less for a gait that keeps time, as a drill does.
   */
  unevenness?: number;

  /**
   * Whether the cadence is called from outside, as a drill's count is: the take
   * keeps the planned step times when there is no locked cue track. A locked
   * track supplies its own phase correction. When absent or false, a take whose
   * timing is free varies its steps about the planned period.
   */
  called?: boolean;

  /**
   * Heel elevation in degrees about the toes' joint. A walking gait with a
   * positive elevation bears on the forefoot while travelling, turning and
   * at arrival. A gait with flight returns to a flat stance at its stop.
   * With no elevation a walk uses its ordinary heel and toe rockers.
   */
  heels?: number;

  /**
   * A leg kept straight, whose foot swings with its stiff share of the gait's
   * lift, barely clearing the floor: a stiff-knee gait. Both knees fold when
   * absent.
   */
  stiff?: "left" | "right";

  /**
   * A limp: the leg spared, and the share by which each step standing on it is
   * cut short and each step standing on the other drawn out, as a painful leg
   * is stood on briefly (the antalgic gait of Perry and Burnfield's Gait
   * Analysis).
   */
  limp?: IAutoMovieMotionHumanWalkGait.ILimp;

  /**
   * The trunk's lean over the leg that bears the body, degrees, at the middle
   * of its stance: a positive lean tips toward that leg, as a painful hip makes
   * it, and a negative one away from it. Equal leans of both legs are a waddle.
   * The trunk stays upright from side to side when absent.
   */
  list?: Readonly<Record<"left" | "right", number>>;

  /**
   * The sole's pitch as it meets the floor, degrees: positive lands on the
   * heel, 0 on the flat foot and negative on the forefoot. The pace's own
   * landing when absent.
   */
  landing?: number;

  /**
   * The feet's outward turn from the heading, degrees; negative turns the toes
   * in. The performer's own standing turn when absent.
   */
  toeOut?: number;

  /**
   * How the body wanders about its route: a path of a stated breadth drawn from
   * the performer's seed. It keeps to its route when absent.
   */
  drift?: IAutoMovieMotionHumanWalkGait.IDrift;

  /**
   * How far repeated steps differ, drawn from the performer's seed. Only
   * `unevenness` varies the steps when absent.
   */
  scatter?: IAutoMovieMotionHumanWalkGait.IScatter;
}

/** Named shapes of `IAutoMovieMotionHumanWalkGait`. */
export namespace IAutoMovieMotionHumanWalkGait {
  /** The `bob` of `IAutoMovieMotionHumanWalkGait`. */
  export interface IBob {
    /** Mean pelvis displacement in hip-height units. */
    mean: number;
    /** Vertical oscillation amplitude in hip-height units. */
    amplitude: number;
  }

  /** The `arms` of `IAutoMovieMotionHumanWalkGait`. */
  export interface IArms {
    /** Shoulder swing amplitude in clinical degrees. */
    shoulder: number;
    /** Mean elbow flexion in clinical degrees. */
    elbow: number;
    /** Elbow flexion swing amplitude in clinical degrees. */
    swing: number;
    /**
     * Shoulder flexion the swing goes about, clinical degrees: arms carried
     * forward and up. The arms swing about hanging when absent.
     */
    flexion?: number;
    /**
     * Shoulder abduction through the stride, clinical degrees: arms held out
     * for balance. The arms stay beside the body when absent.
     */
    abduction?: number;
  }

  /** The `drift` of `IAutoMovieMotionHumanWalkGait`. */
  export interface IDrift {
    /**
     * The greatest distance from the route to either side, hip heights.
     *
     * @exclusiveMinimum 0
     */
    across: number;
    /**
     * The mean count of strides from one side to the other and back.
     *
     * @exclusiveMinimum 1
     */
    strides: number;
  }

  /**
   * The `scatter` of `IAutoMovieMotionHumanWalkGait`: standard deviations about
   * the gait's own values.
   */
  export interface IScatter {
    /**
     * Of the step length, as a share of it.
     *
     * @minimum 0
     */
    length: number;
    /**
     * Of the step width, hip heights.
     *
     * @minimum 0
     */
    width: number;
    /**
     * Of the step period, as a share of it.
     *
     * @minimum 0
     */
    period: number;
  }

  /** The `limp` of `IAutoMovieMotionHumanWalkGait`. */
  export interface ILimp {
    /** Leg whose stance is shortened to spare it. */
    side: "left" | "right";
    /**
     * Dimensionless fraction removed from stance on the spared leg and added to
     * stance on the other leg.
     */
    share: number;
  }
}
