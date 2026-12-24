import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieStagingVelocity } from "../IAutoMovieStagingVelocity";

/** A link that has come off its body, at one moment. What hangs on it goes with it. */
export interface IAutoMovieResolvedParted {
  /** Number of the link in the rig. Its joint keeps its last values and places nothing. */
  readonly link: number;

  /** The link in the world. */
  readonly frame: IAutoMovieRigidTransform;

  /** Its velocity in world axes, or `null` when it is unknown. */
  readonly velocity: Required<IAutoMovieStagingVelocity> | null;
}
