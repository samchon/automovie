import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieStagingResult } from "@automovie/interface";

/** Tell from a rig alone what two of its frames can never do. */
export namespace AutoMovieKinematicsReach {
  /** What is asked. */
  export interface IProps {
    /** The rig. */
    readonly rig: IAutoMovieResolvedRig;

    /** The frame that is held. */
    readonly from: IAutoMovieResolvedRig.IFixed;

    /** The frame that moves. */
    readonly to: IAutoMovieResolvedRig.IFixed;

    /** Numbers of the coordinates that may move, or `null` for all. */
    readonly free: Int32Array | null;

    /** Values of the others, by number. */
    readonly values: Float64Array;
  }

  /** What no pose goes beyond. */
  export interface IReach {
    /** Least distance between both origins, metres. */
    readonly least: number;

    /** Greatest distance between both origins, metres. */
    readonly most: number;

    /**
     * Greatest turn between both frames from that at rest, degrees. A coordinate that
     * may not move counts with its own distance from rest.
     */
    readonly turn: number;
  }

  /**
   * Bound the distance and the turn between two frames over all admitted values.
   *
   * Every pose within the ranges lies within the bounds. The reverse is not
   * promised: a distance between them may still be out of reach. So a wish beyond
   * the bounds is proven to be impossible, and one within them is not proven to be
   * possible.
   *
   * It is asked once for a pair of frames. The cost is one step for each joint
   * between them.
   */
  export function bound(props: IProps): IAutoMovieStagingResult<IReach> {
    // @todo Bound the lengths between the joints with their ranges from one frame
    // to the other. It proves that a wish is impossible before any solve.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsReach.bound", props);
  }
}
