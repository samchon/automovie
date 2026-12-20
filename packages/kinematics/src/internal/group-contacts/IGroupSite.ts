import type {
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

export interface IGroupSite extends Reader.IMaterialPoint {
  readonly index: number;
  readonly bone: AutoMovieHumanoidBone;
  readonly speed: number;
  readonly spin: number;
}
