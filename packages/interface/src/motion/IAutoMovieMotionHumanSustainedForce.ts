import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanForceSite } from "./AutoMovieHumanForceSite";

/**
 * A world force in newtons acting on a performer over a film-time interval in
 * seconds. The force may be constant or a deterministic callback of film time.
 */
export interface IAutoMovieMotionHumanSustainedForce {
  /** The discriminator. */
  kind: "sustained";

  /** The person it acts on. */
  subject: string;

  /** Where it acts. */
  at: AutoMovieHumanForceSite;

  /** Film seconds, start. */
  from: number;

  /** Film seconds, end. */
  to: number;

  /** World newtons on the body, constant or a pure function of film seconds. */
  force: IAutoMovieMotionHumanSustainedForce.Value;
}

export namespace IAutoMovieMotionHumanSustainedForce {
  /** A tagged force value: constant, or a rule of film time. */
  export type Value = IConstant | IRule;

  /**
   * A pure, deterministic force rule.
   *
   * @param seconds Film seconds within the force's interval.
   * @returns The world force at that second, newtons.
   */
  export type Read = (seconds: number) => IAutoMovieVector3;

  /**
   * A force value as authored: tagged, a bare vector read as `constant`, or a
   * bare function read as `rule`.
   */
  export type ValueInput = Value | IAutoMovieVector3 | Read;

  /** A force constant over the whole interval. */
  export interface IConstant {
    /** Discriminant of the constant force. */
    type: "constant";

    /** The world force, newtons. */
    value: IAutoMovieVector3;

    /** Never present: a constant force has no rule. */
    read?: never;
  }

  /** A force given by a rule of film time. */
  export interface IRule {
    /** Discriminant of the force rule. */
    type: "rule";

    /** Reads the world force at a film second. */
    read: Read;

    /** Never present: a rule states no constant value. */
    value?: never;
  }
}
