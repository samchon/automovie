import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

/** Circumference equals tooth count times pitch in metres. */
export function pitchRadius(
  teeth: number,
  pitch: number,
): IAutoMovieModelDeclaration.IArithmetic<never> {
  return { operator: "/", left: scaled<never>(teeth, pitch), right: scaled<never>(2, Math.PI) };
}
