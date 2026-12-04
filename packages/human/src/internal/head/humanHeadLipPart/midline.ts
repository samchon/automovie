import type { AutoMovieVector3Tuple, IAutoMovieHumanHeadLayout } from "@automovie/interface";

export function midline(
  plan: IAutoMovieHumanHeadLayout,
  upper: boolean,
): AutoMovieVector3Tuple {
  const point: [number, number] = upper
    ? plan.landmarks.labraleSuperius
    : plan.landmarks.labraleInferius;
  return [point[0], point[1], 0];
}
