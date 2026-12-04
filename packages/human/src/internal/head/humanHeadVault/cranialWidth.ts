import type { IAutoMovieHumanHeadLandmarks, IAutoMovieHumanHeadLayout } from "@automovie/interface";
import { AutoMovieHumanHeadMath } from "../../../generation/AutoMovieHumanHeadMath";
import { AutoMovieHumanHeadPrior } from "../../../generation/AutoMovieHumanHeadPrior";

export function cranialWidth(
  plan: IAutoMovieHumanHeadLayout,
  y: number,
): number {
  const m: IAutoMovieHumanHeadLandmarks = plan.landmarks;
  const g: number = m.glabella[1];
  if (y >= g) return AutoMovieHumanHeadMath.crownShare(y, g, plan.vertex - g);
  // Under the eurion's height the vault narrows to the cranial base's
  // width at the tragion.
  const u: number = (g - y) / Math.max(1, g - m.tragion[1]);
  const base: number = AutoMovieHumanHeadPrior.PRIOR.frame.base;
  return Math.max(0.5, 1 - (1 - base) * u * u);
}
