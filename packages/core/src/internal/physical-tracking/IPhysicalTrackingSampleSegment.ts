import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One segment of an authored target and its rotation toward the next. */
export interface IPhysicalTrackingSampleSegment {
  bone: string;
  position: IAutoMovieVector3;
  key: IAutoMovieQuaternion;
  between: ((u: number) => IAutoMovieQuaternion) | undefined;
}
