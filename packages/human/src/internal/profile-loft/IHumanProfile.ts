import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** One closed sketch on a plane of its part. */
export interface IHumanProfile {
  readonly plane: IHumanProfile.IAcross | IHumanProfile.IPlaced;
  /** Sketch points in millimetres from the plane's origin. */
  readonly points: readonly IHumanProfile.IPoint[];
  /**
   * How far each point counts, 0 to 1, where the part merges with others. Every
   * point counts fully when absent.
   */
  readonly trust?: readonly number[];
}

export namespace IHumanProfile {
  /**
   * A place in the plane, and its height off the plane where a loop of skin
   * does not lie flat.
   */
  export type IPoint = readonly [side: number, front: number, rise?: number];

  /** A plane across the path of the part. */
  export interface IAcross {
    readonly type: "across";
    /** Segment of the path, counted from its first rig point. */
    readonly segment: number;
    /** Position along the segment. Values outside 0..1 extend its ends. */
    readonly fraction: number;
    /** Degrees that lean the plane about its front and its side axis. */
    readonly lean?: readonly [front: number, side: number];
  }

  /** A plane of its own, fixed to the first rig point of the path. */
  export interface IPlaced {
    readonly type: "placed";
    /** Left, up and forward from the rig point, in millimetres. */
    readonly origin: AutoMovieVector3Tuple;
    /** Unit axes of the sketch, square to each other. */
    readonly side: AutoMovieVector3Tuple;
    readonly front: AutoMovieVector3Tuple;
  }
}
