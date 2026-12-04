import type { IAutoMovieHumanHeadLayout, IAutoMovieHumanHeadPrior } from "@automovie/interface";
import { AutoMovieHumanHeadPrior } from "../../../generation/AutoMovieHumanHeadPrior";

export function atTragion(
  plan: IAutoMovieHumanHeadLayout,
  height: number,
): IAutoMovieHumanHeadLayout {
  const frame: IAutoMovieHumanHeadPrior.IFrame =
    AutoMovieHumanHeadPrior.PRIOR.frame;
  const squared: number =
    (frame.tragion * plan.length) ** 2 -
    ((frame.base * plan.breadth) / 2) ** 2 -
    (plan.nasion - height) ** 2;
  if (Math.abs(height) === Infinity || squared <= 0)
    throw new Error(
      "Selected tragion height cannot span the retained t-n norm and base width",
    );
  const depth: number = Math.sqrt(squared);
  const x: number = plan.landmarks.nasion[0] - depth;
  return {
    ...plan,
    landmarks: {
      ...plan.landmarks,
      tragion: [x, height],
      zygion: [x + frame.arch * depth, plan.landmarks.zygion[1]],
    },
  };
}
