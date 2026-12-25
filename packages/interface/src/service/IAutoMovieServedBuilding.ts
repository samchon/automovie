import type { IAutoMovieSpaceLayer } from "../architecture/IAutoMovieSpaceLayer";
import type { IAutoMovieServiceNetwork } from "./IAutoMovieServiceNetwork";

/** A service network with the building that it serves. */
export interface IAutoMovieServedBuilding {
  /** Its systems, nodes, runs, sleeves and wet zones. */
  network: IAutoMovieServiceNetwork;

  /** The building whose spaces and boundaries the network names. */
  environment: IAutoMovieSpaceLayer;
}
