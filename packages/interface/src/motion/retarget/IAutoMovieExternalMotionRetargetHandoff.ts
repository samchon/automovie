import type { IAutoMovieClipMap } from "../../staging/clip/IAutoMovieClipMap";

/** How a take is fitted to another rig. */
export interface IAutoMovieExternalMotionRetargetHandoff {
  /** Mode discriminator. */
  mode: "retarget";

  /** Deep copy of the decision's map. The fit leaves out an entry that names nothing. */
  map: IAutoMovieClipMap;

  /** The decision's target identity, as it was stated. */
  target: string;
}
