import type { IAutoMovieEnvironmentSpecies, IAutoMovieModel } from "@automovie/interface";

/** A species with its model. */
export interface ITerrainSpecies {
  /** What the author states. */
  readonly source: IAutoMovieEnvironmentSpecies;

  /** Its model at rest. */
  readonly model: IAutoMovieModel;

  /** Each plant's height over the model's, or `undefined` for the model's. */
  readonly height: IAutoMovieEnvironmentSpecies.IRange | undefined;

  /** Each plant's width over the model's, or `undefined` for the model's. */
  readonly width: IAutoMovieEnvironmentSpecies.IRange | undefined;
}
