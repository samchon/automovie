import type { IAutoMovieMotionHumanLayer } from "@automovie/interface";

export type IHumanGazeContext = Pick<
  IAutoMovieMotionHumanLayer.IContext,
  "body" | "prepareAim"
>;
