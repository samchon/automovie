import type { IAutoMovieMotionHumanBend } from "@automovie/interface";

/**
 * The elbow presets, in upper-arm lengths from the shoulder's rest place
 * (provisional shares, each the value its first user was captured with).
 */
export const HUMAN_BEND_ARM_SHARES: Readonly<
  Record<IAutoMovieMotionHumanBend.Arm, Readonly<IAutoMovieMotionHumanBend.IShares>>
> = {
  hang: { out: 0.4, up: -1, forward: -0.5 },
  tucked: { out: 0.35, up: -1, forward: -0.3 },
  behind: { out: 0.35, up: -0.9, forward: -0.4 },
  front: { out: 0.3, up: -0.9, forward: 0.1 },
  folded: { out: 0.3, up: -0.9, forward: 0.3 },
  forward: { out: 0.1, up: -0.8, forward: 0.6 },
  akimbo: { out: 0.9, up: -0.4, forward: -0.1 },
  raised: { out: 0.9, up: 0.5, forward: 0.3 },
};
