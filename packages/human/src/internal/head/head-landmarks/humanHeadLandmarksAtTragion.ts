import type {
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadPrior,
} from "@automovie/interface";

import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";

/**
 * Place the selected tragion height and retained t-n norm together. The base
 * half-width is the prior's declared t-t construction; the selected drop law
 * must not replace Y after X closed a different chord. Zygion retains its
 * declared share of that same forward depth.
 */
export function humanHeadLandmarksAtTragion(
  plan: IAutoMovieHumanHeadLayout,
  height: number,
): IAutoMovieHumanHeadLayout {
  const frame: IAutoMovieHumanHeadPrior.IFrame =
    HUMAN_HEAD_PRIOR_PRIOR.frame;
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
