import type { IAutoMovieProficiency } from "../../profile/IAutoMovieProficiency";

/**
 * A performer's resolved overall and per-axis proficiency in [0, 1], with the
 * seed shared by deterministic action variation. HumanSkill.resolve produces
 * this record; action families own their measured interpolation endpoints.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanSkill {
  /**
   * The overall value in [0, 1].
   *
   * @minimum 0
   * @maximum 1
   */
  p: number;

  /** Each axis's value in [0, 1]. */
  axes: Readonly<Record<IAutoMovieProficiency.Axis, number>>;

  /** The chain seed every draw starts from. */
  seed: string;
}
