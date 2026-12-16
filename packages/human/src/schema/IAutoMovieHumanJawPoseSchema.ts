import type { IAutoMovieHumanJawPose } from "@automovie/interface";

/**
 * Jaw travel from rest for typia validation. Opening at the incisors, forward
 * protrusion and lateral excursion use millimetres. Positive lateral excursion
 * moves toward the person's left.
 */
export type IAutoMovieHumanJawPoseSchema = IAutoMovieHumanJawPose & {
  /**
   * Lower incisor travel from neutral in millimetres.
   *
   * @minimum 0
   */
  opening?: number;

  /**
   * Forward displacement of the lower incisors from rest. The registered
   * endpoint or polygon channel determines the limit.
   *
   * @minimum 0
   */
  protrusion?: number;

  /**
   * Lateral excursion from the neutral lower midline, positive toward the person's left.
   *
   * @minimum -25
   * @maximum 25
   */
  lateralExcursion?: number;
};
