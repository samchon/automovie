import type {
  IAutoMovieBuiltSpace,
  IAutoMovieBuiltSurface,
} from "@automovie/interface";

/** One docked landing's room and its fixed support. */
export interface ILiftLandingSpaceResult {
  space: IAutoMovieBuiltSpace;
  support: IAutoMovieBuiltSurface;
}
