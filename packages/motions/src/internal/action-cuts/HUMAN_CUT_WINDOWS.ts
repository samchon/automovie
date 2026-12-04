import type {
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanInterruptRow,
} from "@automovie/interface";

/** Resolve named windows to their shared authored source bounds. */
export const HUMAN_CUT_WINDOWS: Readonly<
  Record<
    IAutoMovieMotionHumanCut.Window,
    IAutoMovieMotionHumanInterruptRow.IWindow
  >
> = {
  anytime: { start: 0, end: 1 },
  fromStroke: { start: "stroke", end: 1 },
  fromStrokeEnd: { start: "strokeEnd", end: 1 },
  fromRelax: { start: "relax", end: 1 },
};
