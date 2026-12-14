import type { IAutoMovieBuiltConnector } from "@automovie/interface";

/** A connector's serving spaces and cumulative three-dimensional lengths. */
export interface IConnectorGeometry {
  connector: IAutoMovieBuiltConnector;
  spaces: readonly string[];
  lengths: readonly number[];
}
