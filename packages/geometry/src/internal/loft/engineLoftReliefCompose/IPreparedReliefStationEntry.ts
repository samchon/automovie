import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";

/** Phase window, bearing and station basis for one unshifted relief. */
export interface IPreparedReliefStationEntry {
  readonly relief: IAutoMovieLoftRelief;
  readonly phaseStart: number;
  readonly span: number;
  readonly phaseCenter: number;
  readonly su: number;
  readonly sv: number;
  readonly rows: number;
  readonly coordinate: number;
  /** Negative until the first phase inside the relief window. */
  iu: number;
  wu: readonly number[];
  du: readonly number[];
  eu: readonly number[];
  readonly bearingCross: AutoMovieVector3Tuple | undefined;
}
