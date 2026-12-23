import type { IAutoMovieMotionHumanAttribute } from "../law/IAutoMovieMotionHumanAttribute";

/**
 * A named group's distributions: its members'
 * proficiency `p` and each attribute.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanEnsemblePreset {
  /** The members' proficiency `p`. */
  proficiency: IAutoMovieMotionHumanAttribute.IDistribution;

  /** Each attribute's distribution. */
  attributes: Readonly<
    Record<
      IAutoMovieMotionHumanAttribute.Name,
      IAutoMovieMotionHumanAttribute.IDistribution
    >
  >;
}

/** The named groups of an ensemble. */
export namespace IAutoMovieMotionHumanEnsemblePreset {
  /** The preset names. */
  export type Name =
    /**
     * Drilled regulars: proficiency 0.9, discipline 0.95, morale 0.9, the
     * steadiest and most uniform; a parade or a disciplined advance.
     */
    | "elite"
    /** Line troops: proficiency 0.7, discipline 0.75, morale 0.75. */
    | "line"
    /**
     * Militia: proficiency 0.4, discipline 0.4, morale 0.55; a levy that breaks
     * sooner.
     */
    | "militia"
    /**
     * A rabble: proficiency 0.25, discipline 0.1, morale 0.35, the most varied;
     * a mob.
     */
    | "rabble"
    /**
     * Civilians: proficiency 0.4, discipline 0.2, morale 0.7, undrilled but
     * calm; a street crowd. Every value is provisional.
     */
    | "civilians";
}
