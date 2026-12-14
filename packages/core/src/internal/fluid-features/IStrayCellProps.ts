import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieFluidDomain,
} from "@automovie/interface";

/** One fluid lattice measured against one basin space and its descendants. */
export interface IStrayCellProps {
  environment: IAutoMovieBuiltEnvironment;
  space: string;
  domain: IAutoMovieFluidDomain;
}
