import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/* A segment's frame and the vector to its child, world metres. */
export interface ISegmentEnds {
  from: IAutoMovieRigidTransform;
  axis: IAutoMovieVector3;
}
