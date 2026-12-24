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

  /** The posture in which the body is drawn. Omitted, arms and legs stand a little apart. */
  posture?: IAutoMovieHumanPosture;

  /** Joints that go less or farther than those of most people. Omitted, each has the usual range. */
  jointRanges?: readonly IAutoMovieHumanJointRange[];
}
