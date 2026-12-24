import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import type { ITouchPair } from "../surface-touch/ITouchPair";

/** How two surfaces that meet are compared. */
export interface ISurfacesAsk {
  /** Number of the moment from which the place of the second one is its slip, or -1 when that is no slip or none is asked. */
  readonly from: number;

  /** What gives their distance, or `null` when it is not asked. */
  readonly height: ISurfacesAsk.IHeight | null;

  /** What gives the slip of a round one, or `null` when neither is round or none is asked. */
  readonly rolls: ISurfacesAsk.IRolls | null;
}

export namespace ISurfacesAsk {
  /** One surface over the other one. */
  export interface IHeight {
    /** The side that lies under the other one. */
    readonly plane: "a" | "b";

    /** The surface over it, in the axes of its own frame. */
    readonly over: ISurfacePoints;

    /** Both surfaces, or `null` where the lower one is flat and its plane stands for it. */
    readonly touch: ITouchPair | null;
  }

  /** A surface that rolls or slides over the other one. */
  export interface IRolls extends IHeight {
    /** Where the upper one is at a known slip, or `null` where both begin to meet. */
    readonly reference: AutoMovieKinematicsStatementMeasuring.IRolled | null;
  }
}
