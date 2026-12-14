import type { AutoMovieCoreWind } from "@automovie/core";

export interface IWorldHinge<Link extends string> {
  link: Link;
  branch: AutoMovieCoreWind.IBranch;
  projection: number;
  path: string;
}
