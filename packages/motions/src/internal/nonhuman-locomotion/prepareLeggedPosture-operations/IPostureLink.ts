import type { IAutoMovieQuaternion } from "@automovie/interface";

export interface IPostureLink<Link extends string> {
  link: Link;
  rotation(t: number): IAutoMovieQuaternion;
}
