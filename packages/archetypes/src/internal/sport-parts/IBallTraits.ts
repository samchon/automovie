import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { PartMeasure } from "../animal-parts/PartMeasure";

/** What a ball is beside its size, its weight and its matter. */
export interface IBallTraits {
  /** Its color, `#rrggbb`. */
  readonly color?: string;

  /** How thick the wall of a hollow ball is, metres; too thin to count when absent. */
  readonly wall?: PartMeasure;

  /**
   * Share of its speed with which it comes back from a rigid floor. All matter of one name in
   * a model answers alike, so two balls of one matter in one model state the same share.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly restitution?: number;

  /**
   * Metres by which the force that bears the rolling ball lies ahead of its touch, its
   * coefficient of rolling resistance times its radius; it rolls on without loss when absent.
   *
   * @minimum 0
   */
  readonly rolling?: number;

  /** Surface of the ball in high detail, in the frame of its own middle. */
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}
