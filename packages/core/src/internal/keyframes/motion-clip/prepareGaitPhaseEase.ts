import type { IAutoMovieGaitLimb } from "@automovie/interface";

import { prepareCubicBezierEasing } from "../motion-sampling/prepareCubicBezierEasing";
import { prepareEase } from "../motion-sampling/prepareEase";

/** Prepare one gait half's easing: its Bézier when given, else its named curve. */
export function prepareGaitPhaseEase(
  curve: IAutoMovieGaitLimb["stanceEasing"],
  bezier: IAutoMovieGaitLimb["stanceBezier"],
): (u: number) => number {
  return curve === "cubicBezier" && bezier !== undefined && bezier !== null
    ? prepareCubicBezierEasing([bezier.x1, bezier.y1, bezier.x2, bezier.y2])
    : prepareEase(curve ?? "linear");
}
