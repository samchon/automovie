import type {
  IAutoMovieComputeModelRestExtent,
  IAutoMovieModel,
} from "@automovie/interface";

/** A model source as the services read it. Equal sources give the same object. */
export interface IEnvironmentModel {
  /** The model at rest, with its joints and sites as affordances. */
  readonly model: IAutoMovieModel;

  /**
   * The box about its vertices at rest, in its own space; `null` when it has
   * none, as an imported file without a proxy.
   */
  readonly bounds: IAutoMovieComputeModelRestExtent.IResult;
}
