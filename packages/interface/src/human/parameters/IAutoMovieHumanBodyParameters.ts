import type { IAutoMovieHumanBodyAnatomy } from "../body/IAutoMovieHumanBodyAnatomy";
import type { IAutoMovieHumanJointRange } from "../body/IAutoMovieHumanJointRange";
import type { IAutoMovieHumanPosture } from "../body/IAutoMovieHumanPosture";

/**
 * Primary body parameter record. Lengths use mm; each field keeps the unit and
 * the published definition its own documentation states.
 */
export interface IAutoMovieHumanBodyParameters {
  /**
   * Stature, tapes, segment lengths, skeletal breadths, landmark heights and
   * fat percentage; each omitted measure takes its survey default.
   */
  anatomy: IAutoMovieHumanBodyAnatomy;

  /**
   * Age in completed years. It bears on the mass that a share of fat stands for
   * where neither waist nor hip is stated, on the strength of the joints and,
   * below 18, on each measure that is not stated, which is then the usual one of
   * a growing person of that stature. For the strength the age of a survey prior
   * counts first. Omitted, each law takes the
   * age that its own documentation states.
   *
   * @type int64
   * @minimum 0
   * @maximum 9007199254740991
   */
  ageYears?: number;

  /** The posture in which the body is drawn. Omitted, arms and legs stand a little apart. */
  posture?: IAutoMovieHumanPosture;

  /** Joints that go less or farther than those of most people. Omitted, each has the usual range. */
  jointRanges?: readonly IAutoMovieHumanJointRange[];
}
