import type { IAutoMovieGeometryReachChain } from "./IAutoMovieGeometryReachChain";
import type { IAutoMovieGeometrySelector } from "./IAutoMovieGeometrySelector";

/** The `query: "reach"` variant of `IAutoMovieGeometryQuery`. */
export interface IAutoMovieGeometryQueryReach {
  /** Reachability query. */
  query: "reach";

  /** Actor id. */
  actor: string;

  /** Optional shot that disambiguates actors appearing more than once. */
  shot?: string;

  /** Target selector. */
  target: IAutoMovieGeometrySelector;

  /** Optional shot time in seconds. */
  time?: number;

  /**
   * The one run of joints that may move, such as from the hips to the tip of a
   * tool in the hand. Omitted, every limb of the rig is answered, each from its
   * first joint after a branch to the origin of its last joint.
   */
  chain?: IAutoMovieGeometryReachChain;
}
