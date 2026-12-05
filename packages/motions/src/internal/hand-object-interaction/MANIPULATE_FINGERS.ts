import type { IAutoMovieMotionHumanManipulate } from "@automovie/interface";

/**
 * The digits of Finger, as data, thumb to little finger.
 */
export const MANIPULATE_FINGERS = [
  "thumb",
  "index",
  "middle",
  "ring",
  "little",
] as const satisfies readonly NonNullable<IAutoMovieMotionHumanManipulate.Finger>[];
