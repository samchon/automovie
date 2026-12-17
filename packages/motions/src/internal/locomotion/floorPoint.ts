import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Name a point of the floor as a frame target. */
export function floorPoint(
  position: IAutoMovieVector3,
): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}
