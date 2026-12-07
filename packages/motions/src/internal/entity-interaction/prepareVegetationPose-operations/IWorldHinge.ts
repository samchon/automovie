import { AutoMovieEngineWind } from "@automovie/engine";

export interface IWorldHinge<Link extends string> {
  link: Link;
  branch: AutoMovieEngineWind.IBranch;
  sign: number;
  path: string;
}
