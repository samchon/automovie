import type { IAutoMovieMotionHumanContactWindowPropSupport } from "@automovie/interface";

/** The window and foot of a one-foot support. */
export interface IOneFootWindow {
  start: number;
  end: number;
  clockEnd: number;
  side: "left" | "right";
  height: number;
  on?: IAutoMovieMotionHumanContactWindowPropSupport;
}
