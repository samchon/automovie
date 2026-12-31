import type { IAutoMovieEnvironmentCarrierStopBase } from "./IAutoMovieEnvironmentCarrierStopBase";

/** A stop using the car's own opening controls and a directly named site. */
export interface IAutoMovieEnvironmentCarrierStopSite extends IAutoMovieEnvironmentCarrierStopBase {
  /** A stop without an explicit selector uses its site directly. */
  readonly type?: "site";

  /** Aperture with +Z facing out, or surface crossed at the edge nearest the outside of the car. */
  readonly site: string;

  readonly entrance?: never;
}
