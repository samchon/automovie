import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IStuntFallLiveBlend } from "./IStuntFallLiveBlend";

/** Blend the root between the ends, each end read live when the blend gives it. */
export function prepareStuntFallBlendRoot<Input>(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  { fromRoot, toRoot }: IStuntFallLiveBlend<Input>,
): (weight: number, input: Input) => IAutoMovieVector3 {
  if (fromRoot === undefined && toRoot === undefined)
    return AutoMovieEngineVector3.prepareLerp(from, to);
  const startAt: (input: Input) => IAutoMovieVector3 = fromRoot ?? (() => from);
  const endAt: (input: Input) => IAutoMovieVector3 = toRoot ?? (() => to);
  return (weight, input): IAutoMovieVector3 => {
    const start: IAutoMovieVector3 = startAt(input);
    const end: IAutoMovieVector3 = endAt(input);
    return AutoMovieEngineVector3.addScaled(
      start,
      AutoMovieEngineVector3.subtract(end, start),
      weight,
    );
  };
}
