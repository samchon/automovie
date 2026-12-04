import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";
import { AutoMovieHumanHeadMath } from "../../../generation/AutoMovieHumanHeadMath";

export function profileAt(
  plan: IAutoMovieHumanHeadLayout,
  y: number,
): number {
  const g: number = plan.landmarks.glabella[1];
  return (
    plan.centre +
    (plan.length / 2) *
      AutoMovieHumanHeadMath.crownShare(y, g, plan.vertex - g) +
    AutoMovieEngineNaturalSpline.evaluate(plan.profile, y)
  );
}
