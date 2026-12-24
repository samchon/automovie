import type {
  IAutoMovieExportObservation,
  IAutoMovieFilmDeliveryGeneration,
} from "@automovie/interface";

export interface IDeliveryReduction extends Pick<IAutoMovieFilmDeliveryGeneration.IInfluence,
  "source" | "joints" | "node" | "positions" | "inverse" | "targets"> {
  readonly differences: Float64Array;
  readonly activeVertices?: Int32Array;
  readonly evidence: IAutoMovieExportObservation[];
}
