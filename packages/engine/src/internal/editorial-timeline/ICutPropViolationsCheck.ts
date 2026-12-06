import type { IAutoMovieConstraintViolation } from "@automovie/interface";

/** A refused requirement and the admission findings it reports. */
export interface ICutPropViolationsCheck {
  type: "violations";
  violations: IAutoMovieConstraintViolation[];
}
