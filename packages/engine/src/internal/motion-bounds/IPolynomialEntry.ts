import type { IAutoMovieMotionInterval } from "@automovie/interface";

export interface IPolynomialEntry extends IAutoMovieMotionInterval {
  readonly contact: "crossing" | "tangent" | "touch" | "resolution";
}
