/** Metres that the surfaces of a relation have slid since its begin. */
export interface IAutoMovieStagingMeasureSlip {
  /** The variant. */
  readonly type: "slip";

  /** Id of the relation. */
  readonly relation: string;
}
