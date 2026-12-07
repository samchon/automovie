import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IStaggerDorsalSwing } from "../../IStaggerDorsalSwing";

/**
 * The record of `IStaggerFeetStep`'s site: one step's prepared swing reader,
 * normal and bow.
 */
export type IStaggerFeetStep = {
  normal: IAutoMovieVector3;
  bow: number;
  swung: (t: number) => IStaggerDorsalSwing;
};
