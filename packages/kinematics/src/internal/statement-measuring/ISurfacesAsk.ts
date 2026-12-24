import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";

/** How two surfaces that meet are compared. */
export interface ISurfacesAsk {
  /** Number of the moment from which they lie on each other, or -1 when no slip is asked. */
  readonly from: number;

  /** What gives their distance, or `null` when it is not asked. */
  readonly height: ISurfacesAsk.IHeight | null;
}

export namespace ISurfacesAsk {
  /** One surface over the plane of the other one. */
  export interface IHeight {
    /** The side whose surface is the plane. */
    readonly plane: "a" | "b";

    /** The surface over it, in the axes of its own frame. */
    readonly over: ISurfacePoints;
  }
}
