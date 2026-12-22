/** A circle about the origin of the XZ plane of a path's frame. */
export interface ITraceCircle {
  /** Metres. */
  readonly radius: number;
  /** Where it starts, radians from +X towards +Z. */
  readonly angle: number;
}
