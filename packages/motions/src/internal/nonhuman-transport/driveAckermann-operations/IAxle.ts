import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A wheel: its place of contact at rest, the knuckle the lock leaves to its
 * own angle (its link and the vehicle's side) and the strut that takes its
 * residual.
 */
export interface IAxle<Link extends string> {
  contact: IAutoMovieVector3;
  knuckle: { link: Link; left: boolean } | undefined;
  strut: Link | undefined;
}
