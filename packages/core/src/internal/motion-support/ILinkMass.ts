import type { IAutoMovieVector3 } from "@automovie/interface";

/** A positive mass and its centre in the associated link's frame. */
export interface ILinkMass<Link extends string> {
  link: Link;
  mass: number;
  centre: IAutoMovieVector3;
}
