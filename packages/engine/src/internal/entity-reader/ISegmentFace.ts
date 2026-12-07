import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/* A face's surface frame from its segment's frame and world axis. */
export type ISegmentFace = (
  frame: IAutoMovieRigidTransform,
  worldAxis: IAutoMovieVector3,
) => IAutoMovieRigidTransform | undefined;
