import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A level ground at y = 0.
 */
export const LEVEL: IAutoMovieMotionGround = {
  height: (): number => 0,
  normal: (): IAutoMovieVector3 => ({ x: 0, y: 1, z: 0 }),
};
