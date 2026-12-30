import type {
  IAutoMovieFormationMotion,
} from "@automovie/interface";

import { prepareEase } from "../keyframes/motion-sampling/prepareEase";

export function prepareFormationCueRatio(
  cue: Pick<IAutoMovieFormationMotion, "start" | "end" | "easing">,
): (t: number) => number {
  const { start, end } = cue;
  // Avoid rounding the last pre-end tick onto a step's discontinuity.
  if (cue.easing === "step" || end === start)
    return (t): number => t < end ? 0 : 1;
  const duration: number = end - start;
  const ease = prepareEase(cue.easing);
  if (duration === Infinity)
    return (t): number => t <= start ? 0 : t >= end ? 1 :
      ease((t / 2 - start / 2) / (end / 2 - start / 2));
  // Every prepared easing clamps the elapsed fraction.
  return (t: number): number => ease((t - start) / duration);
}
