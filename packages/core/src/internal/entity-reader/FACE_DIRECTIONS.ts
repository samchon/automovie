import type {
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

export const FACE_DIRECTIONS: Record<
  NonNullable<IAutoMovieMotionFrameTargetSegment["face"]>,
  IAutoMovieVector3
> = {
  front: { x: 0, y: 0, z: 1 },
  back: { x: 0, y: 0, z: -1 },
  left: { x: 1, y: 0, z: 0 },
  right: { x: -1, y: 0, z: 0 },
};
