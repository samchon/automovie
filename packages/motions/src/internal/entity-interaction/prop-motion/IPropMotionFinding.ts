import type { IAutoMovieError } from "@automovie/interface";

/** Facts reported by the operation that could not realize a prop motion. */
export interface IPropMotionFinding {
  axis: string;
  value: unknown;
  feasible: IAutoMovieError.IFeasible | null;
  reason?: string;
  fix: string;
  path?: string;
  expected?: string;
  location?: IAutoMovieError.ILocation;
}
