import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieRig } from "../rig/IAutoMovieRig";
import type { IAutoMovieSkinFloor } from "./IAutoMovieSkinFloor";
import type { IAutoMovieSkinReading } from "./IAutoMovieSkinReading";
import type { IAutoMovieSkinTwist } from "./IAutoMovieSkinTwist";

/**
 * The rig that the parts and skins of a model follow.
 *
 * They name its links. A link that only carries skin, such as a lid or the middle of a forearm, is
 * a link like any other, and its coordinates follow others by the couplings of the rig. What no
 * coupling can state, because it reads frames and not values, stands here beside the rig.
 *
 * The staging of the same body can move a rig with fewer links. The links of both are then the
 * ones with the same id, and the others follow here.
 */
export interface IAutoMovieSkinRig {
  /** Links, joints, channels and couplings. */
  readonly rig: IAutoMovieRig;

  /** Where the root link stands in the frame of the model at rest. */
  readonly root: IAutoMovieRigidTransform;

  /** Turns that spread the twist of a limb along it. Absent, none. */
  readonly twists?: readonly IAutoMovieSkinTwist[];

  /** Floors on which chains of links lie. Absent, none. */
  readonly floors?: readonly IAutoMovieSkinFloor[];

  /** Angles that shapes read of joints which turn by other coordinates. Absent, none. */
  readonly readings?: readonly IAutoMovieSkinReading[];
}
