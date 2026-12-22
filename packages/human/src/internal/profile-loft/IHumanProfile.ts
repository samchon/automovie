/** One closed 2D sketch on a plane across the path of its part. */
export interface IHumanProfile {
  /** Segment of the path, counted from its first rig point. */
  readonly segment: number;
  /** Position along the segment. Values outside 0..1 extend its ends. */
  readonly fraction: number;
  /** Degrees that lean the plane about its front and its side axis. */
  readonly lean?: readonly [front: number, side: number];
  /** Sketch points in millimetres from the path. */
  readonly points: readonly IHumanProfile.IPoint[];
}

export namespace IHumanProfile {
  export type IPoint = readonly [side: number, front: number];
}
