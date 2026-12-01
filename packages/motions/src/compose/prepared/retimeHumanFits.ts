import type {
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import type { IHumanRetiming } from "./IHumanRetiming";

/*
 * A posture's prepared fits moved in time, read at the second they stand for.
 */
export function retimeHumanFits(
  fits: IAutoMovieMotionHumanPreparedFits,
  { offset, scale }: IHumanRetiming,
): IAutoMovieMotionHumanPreparedFits {
  return {
    near: (
      seconds: number,
    ): IAutoMovieMotionHumanResolveHumanPosture.INear =>
      fits.near((seconds - offset) / scale),
    ...(fits.legs === undefined
      ? {}
      : {
          legs: {
            ...fits.legs,
            from: offset + scale * fits.legs.from,
            to: offset + scale * fits.legs.to,
          },
        }),
  };
}
