/** What is wrong with one triangle that a deformation gave. */
export interface IDeformedTriangleFault {
  /** Ordinal of the triangle in the index buffer. */
  triangle: number;

  /** What is wrong with it, as a sentence about that triangle. */
  reason: string;
}
