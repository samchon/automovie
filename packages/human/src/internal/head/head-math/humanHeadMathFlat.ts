import type { IAutoMovieHumanHeadJet } from "@automovie/interface";

/** A jet standing still: a landmark where its contour is level. */
export function humanHeadMathFlat(value: number): IAutoMovieHumanHeadJet {
  return { value, slope: 0, curvature: 0 };
}
