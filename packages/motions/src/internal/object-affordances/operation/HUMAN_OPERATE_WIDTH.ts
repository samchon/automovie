import type { IAutoMovieMotionHumanOperate } from "@automovie/interface";

/**
 * The width of each part a hand aims at, metres (provisional).
 */
export const HUMAN_OPERATE_WIDTH: Readonly<
  Record<IAutoMovieMotionHumanOperate.IMechanism["kind"], number>
> = {
  button: 0.02,
  knob: 0.05,
  slider: 0.03,
  hinge: 0.03,
  insert: 0.03,
};
