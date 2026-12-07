import type { AutoMovieMotionHumanChannel } from "@automovie/interface";

import type { IStep } from "./IStep";

/**
 * A track can need the frame of a bone before its write. Walk the selected
 * tracks backward to include the ancestor edits that place each active
 * track's frame. Execute the selected tracks in their prepared order afterward.
 */
export function projectedSteps(
  steps: readonly IStep[],
  t: number,
  channels: readonly AutoMovieMotionHumanChannel[],
): readonly IStep[] {
  const selected: IStep[] = [];
  const demand: AutoMovieMotionHumanChannel[] = [...channels];
  for (let i: number = steps.length - 1; i >= 0; --i) {
    const step: IStep = steps[i]!;
    if (!step.reads(t, demand)) continue;
    selected.push(step);
    if (step.dependencies === undefined) continue;
    for (const channel of step.dependencies)
      if (!demand.includes(channel)) demand.push(channel);
  }
  return selected.reverse();
}
