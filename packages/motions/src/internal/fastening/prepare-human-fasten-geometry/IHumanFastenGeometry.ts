import type { IAutoMovieVector3 } from "@automovie/interface";

/** A fixed fastener's two contact points and their shared straight stroke. */
export interface IHumanFastenGeometry {
  subject: string;
  articulation: string;
  from: number;
  to: number;
  thumb: IAutoMovieVector3;
  index: IAutoMovieVector3;
  delta: IAutoMovieVector3;
  forward: IAutoMovieVector3;
  thumbSite: string;
  indexSite?: string;
}
