import type {
  IAutoMovieExportObservation,
  IAutoMovieFilmDeliveryGeneration,
} from "@automovie/interface";

export interface IDeliveryReduction extends Pick<IAutoMovieFilmDeliveryGeneration.IInfluence,
  "source" | "joints" | "node" | "positions" | "inverse" | "targets"> {
  readonly differences: Float64Array;
  /** The vertices with a changed weight, ascending. */
  readonly vertices: Int32Array;
  /** The sum of the changes of each of these vertices, without their signs. */
  readonly changes: Float64Array;
  /** The greatest distance of a position from the origin. */
  readonly radius: number;
  /** Room for the upper three rows of the matrix of each joint at a pose. */
  readonly palette: Float64Array;
  readonly evidence: IAutoMovieExportObservation[];
}
