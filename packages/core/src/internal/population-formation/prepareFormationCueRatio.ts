import type {
  IAutoMovieFormationMotion,
} from "@automovie/interface";

import { prepareEase } from "../keyframes/motion-sampling/prepareEase";

export function prepareFormationCueRatio(
  cue: Pick<IAutoMovieFormationMotion, "start" | "end" | "easing">,
): (t: number) => number {
  const { start, end } = cue;
  const duration = end - start;
  const ease = prepareEase(cue.easing);
  return (t: number): number =>
    ease(Math.max(0, Math.min(1, (t - start) / duration)));
}
