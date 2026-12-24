/** Newtons that a relation carries, along its normal or across it. */
export interface IAutoMovieStagingMeasureLoad {
  /** The variant. */
  readonly type: "load";

  /** Id of the relation. */
  readonly relation: string;

  /** Which part of the force. */
  readonly part: "normal" | "across";
}
