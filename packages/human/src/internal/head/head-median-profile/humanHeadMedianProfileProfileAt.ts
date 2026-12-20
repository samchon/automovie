import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";

import { humanHeadMathCrownShare } from "../head-math/humanHeadMathCrownShare";

/**
 * The midline profile's forward place at a height: the vault's ellipse plus
 * the landmarks' spline.
 */
export function humanHeadMedianProfileProfileAt(
  plan: IAutoMovieHumanHeadLayout,
  y: number,
): number {
  const g: number = plan.landmarks.glabella[1];
  return (
    plan.centre +
    (plan.length / 2) *
      humanHeadMathCrownShare(y, g, plan.vertex - g) +
    AutoMovieGeometryNaturalSpline.evaluate(plan.profile, y)
  );
}
