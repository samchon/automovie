import type { IAutoMovieMotionHumanContactWindow, IAutoMovieVector3 } from "@automovie/interface";

import type { Toes as HumanContactWindowToes } from "./Toes";
import type { Foot as HumanContactWindowFoot } from "./Foot";

/**
 * What a foot's windows are timed from.
 */
export interface IPath {
  /**
   * The plan's windows as the law declares them.
   */
  windows: readonly IAutoMovieMotionHumanContactWindow[];

  /**
   * The plan's end, seconds.
   */
  end: number;

  /**
   * Both feet's toe joints at an action second, each in the frame of the
   * support it bears on, metres.
   */
  toes: (t: number) => HumanContactWindowToes;

  /**
   * The least height a foot's toe joint may be shown at over the support
   * beneath a point of its frame, metres: that support's height there plus
   * the toe joint's height above its sole, the source's `ik_foot_height`
   * clamp (`controller.cpp`) over the plan's own supports. Absent, no lock is
   * clamped.
   */
  floor?: (foot: HumanContactWindowFoot, toe: IAutoMovieVector3) => number;
}
