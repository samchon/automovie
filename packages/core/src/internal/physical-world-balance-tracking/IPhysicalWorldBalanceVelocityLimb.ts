import type { IAutoMovieVector3 } from "@automovie/interface";

/** A support limb's endpoint bone and its point in that bone. */
export interface IPhysicalWorldBalanceVelocityLimb {
  bone: string;
  point: IAutoMovieVector3;
}
