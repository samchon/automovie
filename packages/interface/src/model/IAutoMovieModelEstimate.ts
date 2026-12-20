/** An estimate with its independent provenance. */
export interface IAutoMovieModelEstimate<Value> {
  readonly type: "estimated";
  readonly value: Value;
  readonly source: string;
}
