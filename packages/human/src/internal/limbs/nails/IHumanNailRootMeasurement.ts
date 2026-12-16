/** Distal phalanx and section breadth in millimetres in the digit's own chart. */
export interface IHumanNailRootMeasurement {
  readonly phalanx: number;
  /** Read full breadth one plate length proximal to the free edge. */
  readonly width: (length: number) => number;
}
