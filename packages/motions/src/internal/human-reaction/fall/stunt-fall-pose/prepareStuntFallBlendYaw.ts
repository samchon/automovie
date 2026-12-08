import { AutoMovieEngineMath } from "@automovie/engine";

import type { IStuntFallLiveBlend } from "./IStuntFallLiveBlend";

/** Blend the yaw the short way round, or follow a live heading or end yaw. */
export function prepareStuntFallBlendYaw<Input>(
  from: number,
  to: number,
  { heading, toYaw }: IStuntFallLiveBlend<Input>,
): (weight: number, input: Input) => number {
  if (toYaw !== undefined)
    return (weight, input): number =>
      from + AutoMovieEngineMath.wrapDegrees(toYaw(input) - from) * weight;
  if (heading === undefined) {
    const turn: number = AutoMovieEngineMath.wrapDegrees(to - from);
    return (weight): number => from + turn * weight;
  }
  return (_weight, input): number => heading(input);
}
