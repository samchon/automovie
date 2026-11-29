/**
 * How skilled a performer is, from clumsy to expert: a named level or a
 * continuous `p` in [0, 1], with optional per-axis overrides in [0, 1].
 *
 * The named levels are `novice` 0, `amateur` 1/3, `trained` 2/3 and `elite` 1,
 * Fitts and Posner's three learning stages laid end to end in equal thirds
 * (`HumanSkill.LEVELS`). An axis names one dimension motor-learning studies
 * measure separately: `timing` (rhythm variability), `path` (trajectory
 * smoothness and wobble), `balance` (postural sway), `guard` (protective
 * posture kept), `power`, `speed` (peak distal speed), `recovery` (time back to
 * readiness), `reaction` (reaction time), `anticipation` (lead from reading the
 * other's movement) and `sequencing` (proximal-to-distal coordination). An axis
 * absent from `axes` takes the overall value. Proficiency changes timing, path
 * and outcome; it never raises a joint's range of motion.
 *
 * What a level changes. A quantity that a skill governs runs from its novice
 * value to its elite value along its axis by a smoothstep, so the levels sit at
 * 0, 0.26, 0.74 and 1 of the way (`HumanSkill.quantity`). Each action family
 * owns its endpoints and states them on its own type: the strikes' delivery,
 * recovery, peak speed, range share, guard drop and reaction
 * ({@link IAutoMovieMotionHumanPunch}, `StrikingSkill`). Three shared effects
 * (`HumanSkill`) reach only the actions that read them: the timing variability
 * of an interval, 7 % of it plus 25 ms at novice to 2.5 % plus 10 ms at elite
 * (`timing`); the endpoint scatter of a reach, its standard deviation the
 * distance over the time times 0.012 s at novice to 0.004 s at elite (`path`,
 * provisional); and the postural sway, 1.6 times at novice to 1.0 at elite
 * (`balance`, provisional). A phrase whose timing a cue, a score or an authored
 * duration fixes keeps that timing at every level; its skill acts only on the
 * free channels its type names, as the violin stroke's steadier elbow. The
 * performer's `proficiency` is its skill for every action except the families
 * its `skills` name. An action's `manner.consistency` overrides the timing and
 * path skill used for that action's `variation` offsets.
 */
export type IAutoMovieProficiency =
  | IAutoMovieProficiency.Selection
  | IAutoMovieProficiency.Legacy;

/**
 * The ten independent motor-skill dimensions used for proficiency overrides and
 * HumanSkill axis lookup.
 */
export namespace IAutoMovieProficiency {
  /** A tagged proficiency: a named level or a continuous value. */
  export type Selection = ILevel | IContinuous;

  /**
   * An earlier untagged proficiency, identified by whether it gives `level` or
   * `p`.
   */
  export type Legacy = ILegacyLevel | ILegacyContinuous;

  /**
   * A named skill level: `novice` 0, `amateur` 1/3, `trained` 2/3 and `elite`
   * 1.
   */
  export type Level = "novice" | "amateur" | "trained" | "elite";

  /** Proficiency by a named level. */
  export interface ILevel extends ILevelFields {
    /** Discriminant of the named level. */
    type: "level";
  }

  /** Proficiency by a continuous value in [0, 1]. */
  export interface IContinuous extends IContinuousFields {
    /** Discriminant of the continuous value. */
    type: "continuous";
  }

  /** An earlier untagged named level, read as `ILevel`. */
  export interface ILegacyLevel extends ILevelFields {
    /** Absent: the supplied `level` identifies the variant. */
    type?: never;
  }

  /** An earlier untagged continuous value, read as `IContinuous`. */
  export interface ILegacyContinuous extends IContinuousFields {
    /** Absent: the supplied `p` identifies the variant. */
    type?: never;
  }

  /** One measured dimension of skill. */
  export type Axis =
    | "timing"
    | "path"
    | "balance"
    | "guard"
    | "power"
    | "speed"
    | "recovery"
    | "reaction"
    | "anticipation"
    | "sequencing";

  interface IOverrides {
    /** Per-axis overrides in [0, 1]. */
    axes?: Partial<Record<Axis, number>>;
  }

  interface ILevelFields extends IOverrides {
    /** A named level. */
    level: Level;
    p?: never;
  }

  interface IContinuousFields extends IOverrides {
    /** A continuous value in [0, 1]. */
    p: number;
    level?: never;
  }
}
