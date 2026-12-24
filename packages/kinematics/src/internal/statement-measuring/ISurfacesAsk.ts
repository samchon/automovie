import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";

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
  /** One surface over the plane of the other one. */
  export interface IHeight {
    /** The side whose surface is the plane. */
    readonly plane: "a" | "b";

    /** The surface over it, in the axes of its own frame. */
    readonly over: ISurfacePoints;
  }

  /** A round surface over the plane of the other one. */
  export interface IRolls extends IHeight {
    /** Where the round one is at a known slip, or `null` where both begin to meet. */
    readonly reference: AutoMovieKinematicsStatementMeasuring.IRolled | null;
  }
}
