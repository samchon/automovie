/** The plane of touch as one of two surfaces sees it, in the frame that its parts are stored in. */
export interface ISurfaceDriftView {
  /** The place of the gap on that surface. */
  readonly origin: Float64Array;
  /** Both directions of the plane and the normal from A to B. */
  readonly u: Float64Array;
  readonly v: Float64Array;
  readonly normal: Float64Array;
  /** Metres from the place within which the whole surface lies. */
  readonly extent: number;
  /** Metres by which the change of frame may put a corner off. */
  readonly rounding: number;
}
