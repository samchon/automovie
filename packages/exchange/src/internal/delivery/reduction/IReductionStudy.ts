import type {
  IAutoMovieExportObservation,
  IAutoMovieFilmDeliveryGeneration,
} from "@automovie/interface";

import type { IWeightChanges } from "./IWeightChanges";

/** One reduced skin and the worst displacement that has been found of it. */
export interface IReductionStudy extends Pick<
  IAutoMovieFilmDeliveryGeneration.IInfluence,
  "joints" | "node" | "positions" | "inverse" | "targets"
> {
  readonly changes: IWeightChanges;
  /** The greatest distance of a position from the origin. */
  readonly radius: number;
  /** Room for the upper three rows of the matrix of each joint at a pose. */
  readonly palette: Float64Array;
  /** Null before the first pose. */
  worst: IAutoMovieExportObservation | null;
}
