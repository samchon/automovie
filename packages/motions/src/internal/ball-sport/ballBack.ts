import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

/** The back of a ball at its centre's height, facing the striker along a line. */
export function ballBack(
  ball: string,
  line: IAutoMovieMotionFrameTarget,
  attitude: Pick<IAutoMovieMotionFrameTargetProportional, "facing" | "pitch">,
): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: line,
    z: { radii: { [ball]: -1 } },
    ...attitude,
  };
}
