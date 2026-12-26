import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";

/** The link travel, its findings and the laws that hold on one side of a cut. */
export interface ITravelSlice {
  readonly travel: AutoMovieKinematicsLinkTravel.ITravel;
  readonly findings: AutoMovieKinematicsClearanceMeasuring.IReading["findings"];
  readonly pairs: readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[];
}
