import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieBuiltConnector } from "./IAutoMovieBuiltConnector";

/**
 * A stretch through one connector.
 *
 * @todo Waits for the engine to read steps and slopes from any walkable
 *   surface. Then that surface replaces the kind of connector here.
 */
export interface IAutoMovieBuiltRouteConnectorLeg {
  /** Selects a connector stretch. */
  type: "connector";

  /** The connector traversed. */
  connector: string;

  /** The connector's traversal family, so a writer can choose the gait. */
  kind: IAutoMovieBuiltConnector["kind"];

  /** The space it is entered from. */
  from: string;

  /** The space it is left into. */
  to: string;

  /**
   * World waypoints: from the clear floor point beside the entry stop,
   * through the authored route, to the clear floor point beside the exit
   * stop.
   */
  waypoints: IAutoMovieVector3[];
}
