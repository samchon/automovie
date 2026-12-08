import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IArchetypeTowingFront } from "./IArchetypeTowingFront";

/** Two axles that both stay on the ground, the front one steering. */
export interface IArchetypeTowingFixedGroundSupport<Id extends string> {
  /** Selects this support. */
  kind: "fixedGround";

  /**
   * The rear wheel centre, in the trailer's model space, metres, at a
   * positive height above the floor.
   */
  axle: IAutoMovieVector3;

  /** The steering front axle, ahead of the rear axle. */
  front: IArchetypeTowingFront<Id>;

  /**
   * The id of the drawbar's `hinge` contact, if any. It sits at the front
   * pivot with its `+Y` axis along the model's `X`, rests at zero travel, and
   * the coupling rides on it, so it takes up changes in hitch height. Without
   * it the hitch height may not change.
   */
  pitch?: Id;
}
