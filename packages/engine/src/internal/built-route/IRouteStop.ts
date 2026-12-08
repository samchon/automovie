import type {
  IAutoMovieBuiltConnector,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IConnectorGeometry } from "./IConnectorGeometry";

/**
 * One stop of one connector, where its route serves a space.
 */
export interface IRouteStop {
  connector: IAutoMovieBuiltConnector;
  geometry: IConnectorGeometry;

  /**
   * Index into the connector's stops: from, landings, to.
   */
  index: number;

  /**
   * Arc-length fraction of the route.
   */
  at: number;

  /**
   * The authored route point there.
   */
  point: IAutoMovieVector3;
}
