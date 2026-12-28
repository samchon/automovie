import type { IAutoMovieRig, IAutoMovieStagingBody } from "@automovie/interface";

/**
 * A rig without the place in a file from which it is asked.
 *
 * One rig serves everyone who names its declaration, so it holds no place of theirs.
 */
export interface IMadeRig extends Omit<IAutoMovieRig, "location"> {
  /** For an environment, the placement of each solid of its single link, or null for unplaced terrain. */
  readonly obstacles?: readonly (IAutoMovieStagingBody.IPlacement | null)[];
}
