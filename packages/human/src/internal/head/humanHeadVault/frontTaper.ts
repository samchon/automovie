import type { IAutoMovieHumanHeadLandmarks, IAutoMovieHumanHeadLayout } from "@automovie/interface";

export function frontTaper(plan: IAutoMovieHumanHeadLayout): number {
  const m: IAutoMovieHumanHeadLandmarks = plan.landmarks;

  // At the glabella's height the front apex is the glabella and the axis the
  // skull's centre (the neck's lean has left the sections by then).
  const u: number =
    (m.frontal[0] - plan.centre) /
    Math.max(1e-6, m.glabella[0] - plan.centre);
  if (u <= 0 || u >= 1) return 0;
  const v: number = plan.frontalWidth / Math.max(1e-6, plan.breadth / 2);
  const q: number = (1 - u ** plan.vault) ** (1 / plan.vault);
  return Math.max(-0.8, (v / q - 1) / (u * u * u));
}
