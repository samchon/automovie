/** Boxes that hold the whole loft of a sketch, known before it is sampled. */
export interface ILoftSketchBounds {
  /** Box of the ring between each two neighbouring sketches, six numbers each. */
  readonly spans: Float64Array;
  /** Farthest that the curved surface can stand off the triangles of each ring. */
  readonly rises: Float64Array;
  /** Box of all rings. */
  readonly whole: Float64Array;
  /** Greatest of the rises. */
  readonly rise: number;
  /** Greatest absolute coordinate of the whole box. */
  readonly extent: number;
}
