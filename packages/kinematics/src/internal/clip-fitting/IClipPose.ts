/** The rig at one second of the recording. */
export interface IClipPose {
  /** The root link in the frame of the map's place: x, y, z, then the quaternion. */
  readonly root: Float64Array;

  /** The value of each coordinate, in its own unit. */
  readonly values: Float64Array;
}
