import type { IAutoMoviePhysicalSegment } from "@automovie/interface";

/** One trunk segment, its profile place and whether no joint carries it. */
export interface IPhysicalStanceHipTrunkPart {
  index: number;
  segment: IAutoMoviePhysicalSegment;
  root: boolean;
}
