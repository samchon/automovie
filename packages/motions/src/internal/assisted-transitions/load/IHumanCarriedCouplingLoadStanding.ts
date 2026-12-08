import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A bearer at the origin facing +Z in the coupling's stance, upright for a
 * further bearer: its mass and centre, its share of the borne mass with the
 * point its contacts press it at (the share-weighted contact points, the
 * borne centre for a coupling without them), and its feet's midpoint.
 */
export interface IHumanCarriedCouplingLoadStanding {
  mass: number;
  own: IAutoMovieVector3;
  load: number;
  borne: IAutoMovieVector3;
  pivot: IAutoMovieVector3;
}
