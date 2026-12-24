import type { IAutoMovieRigRange } from "@automovie/interface";

/** What one coordinate may be, in its own unit, while the others have some values. */
export interface IRigRoom extends IAutoMovieRigRange {
  /**
   * How both bounds change with each coordinate on which they depend. One that binds nothing
   * at present is listed with 0.
   */
  readonly slopes: readonly IRigRoom.ISlope[];

  /** What gives the least and the greatest value. */
  readonly binds: Readonly<Record<keyof IAutoMovieRigRange, IRigRoom.Reason>>;
}
export namespace IRigRoom {
  /** Field of the rig that states a bound. */
  export type Reason = "range" | "rangeBy" | "twistBySwing";

  /**
   * Change of both bounds for one unit of another coordinate. At a row, where the slope
   * jumps, it is the mean of both sides.
   */
  export interface ISlope extends IAutoMovieRigRange {
    /** Number of the other coordinate. */
    readonly coordinate: number;
  }
}
