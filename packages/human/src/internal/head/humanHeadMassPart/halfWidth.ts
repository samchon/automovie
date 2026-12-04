import type { IAutoMovieHumanHeadLandmarks, IAutoMovieHumanHeadLayout } from "@automovie/interface";
import { AutoMovieHumanHeadMassProfile } from "../../../generation/AutoMovieHumanHeadMassProfile";
import { AutoMovieHumanHeadPrior } from "../../../generation/AutoMovieHumanHeadPrior";
import { AutoMovieHumanHeadVault } from "../../../generation/AutoMovieHumanHeadVault";

export function halfWidth(
  plan: IAutoMovieHumanHeadLayout,
  y: number,
): number {
  const base: number = AutoMovieHumanHeadPrior.PRIOR.frame.base;
  const m: IAutoMovieHumanHeadLandmarks = plan.landmarks;
  const tragion: number = m.tragion[1];
  if (y >= tragion)
    return (plan.breadth / 2) * AutoMovieHumanHeadVault.cranialWidth(plan, y);
  const t: number = (plan.breadth / 2) * base;
  const go: number = m.gonion[1];
  if (y >= go)
    return (
      t +
      (plan.mandibularWidth - t) *
        AutoMovieHumanHeadMassProfile.smooth(
          (tragion - y) / Math.max(1, tragion - go),
        )
    );
  return (
    plan.mandibularWidth +
    (plan.neck.radius - plan.mandibularWidth) *
      AutoMovieHumanHeadMassProfile.smooth(
        (go - y) / Math.max(1, go - plan.y0),
      )
  );
}
