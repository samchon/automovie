/** A measurement reported by the selected source. */
export interface IAutoMovieModelObservation<Value> {
  readonly type: "observed";
  readonly value: Value;
}
