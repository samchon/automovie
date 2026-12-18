import type { IAutoMovieMotionEquine } from "@automovie/interface";

/**
 * Each hitch's places, wheelers first: how many spacings to the left of the pole
 * and how many ranks ahead of the wheelers.
 */
export const EQUINE_HITCHES: Readonly<
  Record<
    IAutoMovieMotionEquine.ITeam["hitch"],
    readonly (readonly [spacings: number, ranks: number])[]
  >
> = {
  pair: [
    [0.5, 0],
    [-0.5, 0],
  ],
  tandem: [
    [0, 0],
    [0, 1],
  ],
  fourInHand: [
    [0.5, 0],
    [-0.5, 0],
    [0.5, 1],
    [-0.5, 1],
  ],
  sixUp: [
    [0.5, 0],
    [-0.5, 0],
    [0.5, 1],
    [-0.5, 1],
    [0.5, 2],
    [-0.5, 2],
  ],
  quadriga: [
    [0.5, 0],
    [-0.5, 0],
    [1.5, 0],
    [-1.5, 0],
  ],
};
