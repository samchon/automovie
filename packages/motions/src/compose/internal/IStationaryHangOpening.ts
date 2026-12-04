import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

/** The verified material holds already borne by the displayed entry. */
export type IStationaryHangOpening = Pick<
  IAutoMovieMotionHumanBase.IHangStance<string>,
  "holds"
>;
