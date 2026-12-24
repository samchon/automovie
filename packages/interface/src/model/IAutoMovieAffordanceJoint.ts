import type { IAutoMovieMotionBranch } from "../motion/command/movement/IAutoMovieMotionBranch";
import type { IAutoMovieAffordanceCoupling } from "./IAutoMovieAffordanceCoupling";
import type { IAutoMovieAffordanceDrive } from "./IAutoMovieAffordanceDrive";
import type { IAutoMovieAffordancePlace } from "./IAutoMovieAffordancePlace";

/**
 * A joint that moves parts of a compiled model. What others move it by touches it at its
 * own surface, as they touch any place.
 */
export interface IAutoMovieAffordanceJoint<
  Id extends string = string,
> extends IAutoMovieAffordancePlace<Id>, IAutoMovieAffordanceDrive {
  /**
   * Largest movement about or along its `axis`, degrees for a `hinge` and metres for a
   * `slider`. Absent, it does not move this way, unless it is `endless`.
   *
   * Positive, except that a joint at this end of its run states 0 with a positive
   * `reverse`.
   *
   * @minimum 0
   */
  travel?: number;

  /**
   * Largest movement the other way from rest, reached by a negative travel, such as a
   * double-acting door's swing. At 0 or absent, travel runs from 0 to `travel`, which is
   * then positive.
   *
   * @minimum 0
   */
  reverse?: number;

  /**
   * Ids of the model's parts that move rigidly with this articulation's travel,
   * such as a door leaf on its hinge. Each id belongs to at most one joint. Absent or
   * empty, the articulation moves no geometry.
   */
  parts?: string[];

  /**
   * Another articulation of the same model whose travel sets this one's, such
   * as a car's road wheels steering with its steering wheel. This travel is
   * `ratio` times the leader's, or the piecewise-linear `table` function of it.
   * A state names the leader, or a follower whose coupling permits `reversible`
   * driving. Absent, the articulation is set on its own.
   */
  follows?: IAutoMovieAffordanceCoupling;

  /**
   * A `hinge`'s limb as a beam along its `+X`, which a sway travel bends in the
   * wind: the bar it carries gives the length and radii, its model the material.
   */
  beam?: IAutoMovieMotionBranch;
}
