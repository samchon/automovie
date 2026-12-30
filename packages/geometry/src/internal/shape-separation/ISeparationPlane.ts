/** The boundary of a half space in the frame of the bone that carries it. */
export interface ISeparationPlane {
  /** Rounded unit normal out of the half space. */
  readonly normal: Float64Array;
  /** Rounded height of the boundary along that normal. */
  readonly height: number;
  /** Original point of the boundary, before any rounding. */
  readonly position: Float64Array;
  /** Original solid quaternion in xyzw order. */
  readonly turns: Float64Array;
}
