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
   * Largest movement of an articulated part. Degrees for a `hinge` opening, a
   * `knob` turn, a `wheel` turn and a `crank` turn (unlimited
   * when absent). Metres for a `slider` travel along `+X` and a `button`,
   * `pedal` or `trigger` press or pull along `-Y`. Absent on any joint but a
   * `crank`, it does not move this way.
   *
   * Positive, except that a joint at this end of its run states 0 with a positive
   * `reverse`.
   *
   * @minimum 0
   */
  travel?: number;

  /**
   * Largest movement of an articulated part the other way from rest, reached by a
   * negative travel: degrees for a turn, such as a double-acting door's swing, metres
   * for a run, such as a slider's along `-X`. At 0, travel runs from 0 to `travel`,
   * which is then positive. Absent, a `wheel` turns `travel` to either side and the
   * others run as at 0.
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
