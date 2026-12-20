import type { IAutoMovieHumanHeadPrior } from "@automovie/interface";

import type { IHumanHeadLayout } from "../head-layout/IHumanHeadLayout";
import type { IHumanTragionFrame } from "../head-layout/IHumanTragionFrame";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";
import { humanHeadGonion } from "./humanHeadGonion";
import { humanHeadTragionDepth } from "./humanHeadTragionDepth";

/**
 * Retain the original t-n sphere and t-t breadth when changing ear height.
 * A public layout without preparation data retains its sagittal chord.
 */
export function humanHeadLandmarksAtTragion(
  plan: IHumanHeadLayout,
  height: number,
): IHumanHeadLayout {
  const frame: IAutoMovieHumanHeadPrior.IFrame =
    HUMAN_HEAD_PRIOR_PRIOR.frame;
  if (!(height < plan.vertex && height > plan.menton))
    throw new Error("Tragion height must lie between menton and vertex");
  const original: IHumanTragionFrame = plan.tragionFrame ?? {
    halfBreadth: (frame.base * plan.breadth) / 2,
    measuredBreadth: false,
    sagittalSquared: (plan.landmarks.nasion[0] - plan.landmarks.tragion[0]) ** 2 +
      (plan.nasion - plan.landmarks.tragion[1]) ** 2,
    arch: frame.arch,
  };
  const depth: number = humanHeadTragionDepth(original, plan.nasion - height);
  const x: number = plan.landmarks.nasion[0] - depth;
  return {
    ...plan,
    anteriorArch: false,
    tragionFrame: original,
    landmarks: {
      ...plan.landmarks,
      tragion: [x, height],
      gonion: humanHeadGonion(
        plan.landmarks.menton,
        [x, height],
        plan.mandibularAngles ?? HUMAN_HEAD_PRIOR_PRIOR.mandible,
        plan.sex,
      ),
      zygion: [x + original.arch * depth, plan.landmarks.zygion[1]],
    },
  };
}
