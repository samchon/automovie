import type { IAutoMovieProductionAcousticResponseAvailable } from "./IAutoMovieProductionAcousticResponseAvailable";
import type { IAutoMovieProductionAcousticResponseUnavailable } from "./IAutoMovieProductionAcousticResponseUnavailable";

/** Bounded room-path result consumed by the production mix. */
export type IAutoMovieProductionAcousticResponse =
  | IAutoMovieProductionAcousticResponseAvailable
  | IAutoMovieProductionAcousticResponseUnavailable;
