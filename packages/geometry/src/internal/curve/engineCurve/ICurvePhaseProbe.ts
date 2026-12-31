/** The active interval selected while admitting a curve's entire phase chart. */
export interface ICurvePhaseProbe {
  readonly parameter: number;
  index: number;
  local: number;
  width: number;
}
