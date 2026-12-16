import type {
  IAutoMovieHumanConicRelief,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanConicReliefTwin } from "../conic-relief/humanConicReliefTwin";

/**
 * Keep a bilateral measurement in one material chart. Reflection v to -v
 * maps the phase interval [a,b] to [-b,-a] and reverses its control
 * columns. Each side keeps its own bone-relative displacement directions.
 */
export function pairHumanMeasuredRelief(
  original: IAutoMovieLoftRelief,
  opposite: Omit<IAutoMovieHumanConicRelief.ITwin, "phases" | "twin">,
): [IAutoMovieLoftRelief, IAutoMovieLoftRelief] {
  const { start, end } = original.phases;
  if (!Number.isFinite(end - start))
    throw new RangeError("A reflected relief needs finite phase endpoints.");
  return [
    original,
    humanConicReliefTwin(original, {
      ...opposite,
      phases: { start: -end, end: -start },
    }),
  ];
}
