import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

/**
 * The inverted line the hands-only stances stay nearest: the whole body a
 * half turn over, the arms in line with the trunk overhead. The stance's
 * solve keeps each wrist in its range and the centre of mass over the palms,
 * so the arms lean over the fingers as far as the wrist's extension requires.
 */
export const INVERTED: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 180,
  roll: 0,
  joints: {
    leftUpperArm: [180, 0, 0],
    rightUpperArm: [180, 0, 0],
  },
};
