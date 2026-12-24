import type { IAutoMovieStationHermite } from "../../../geometry/curve/IAutoMovieStationHermite";


/** One interval's endpoints, weights and combined derivative rows. */
export interface IControls {
  /** Lower endpoint, unchanged for the chain's lifetime. */
  a: IAutoMovieStationHermite.IEnd;
  /** Upper endpoint. */
  b: IAutoMovieStationHermite.IEnd;
  /** Value, slope and curvature interpolation weights. */
  weights: number[][];
  /** Three coefficient rows; lazy rows hold holes until read. */
  c: number[][];
}
