import type { AutoMovieLoftViewSourceOutlines } from "./AutoMovieLoftViewSourceOutlines";
import type { IAutoMovieViewOutline } from "./IAutoMovieViewOutline";

/** The `kind: "shoulder"` variant of `IAutoMovieLoftViewSourceFullness`. */
export interface IAutoMovieLoftViewSourceFullnessShoulder {
  /** Selects one direct common shoulder law plus optional quarter departures. */
  kind: "shoulder";

  /**
   * Prepared dimensionless conic shoulder-share law used by all four quarters
   * before their declared departures.
   */
  owner: IAutoMovieViewOutline.IOutline;

  /**
   * Prepared dimensionless shoulder departures in cyclic +u/+v/-u/-v quarter
   * order, or null for four exact zero departures. Native reading adds each
   * departure to owner before applying the cap shoulder policy.
   */
  departures: AutoMovieLoftViewSourceOutlines | null;
}
