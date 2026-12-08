import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** World guides for the proximal bend and the link immediately above the tip. */
export interface ILeggedArticulationClosureGuide {
  bend: IAutoMovieVector3 | undefined;
  distal: IAutoMovieQuaternion | undefined;
}
