import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { prepareBearingMeasure } from "./prepareBearingMeasure";

/**
 * Let everybody who asks at a second what the same bodies bear share one answer.
 *
 * @param measure Reads it.
 */
export function keepBearings(
  measure: ReturnType<typeof prepareBearingMeasure>,
): ReturnType<typeof prepareBearingMeasure> {
  const known: Readonly<Record<AutoMovieCompilerSide, Map<number | "-0", Map<string, ReturnType<typeof measure.bearing>>>>> = {
    left: new Map(),
    right: new Map(),
  };
  return {
    ...measure,
    bearing: (bodies, second, side, resolution) => {
      const time = Object.is(second, -0) ? "-0" : second;
      let answers: Map<string, ReturnType<typeof measure.bearing>> | undefined = known[side].get(
        time,
      );
      if (answers === undefined) {
        answers = new Map();
        known[side].set(time, answers);
      }
      const own: readonly number[] = [...bodies];
      const key: string = `${own.join()} ${Object.is(resolution, -0) ? "-0" : resolution}`;
      let found: ReturnType<typeof measure.bearing> | undefined = answers.get(
        key,
      );
      if (found === undefined) {
        found = measure.bearing(own, second, side, resolution);
        answers.set(key, found);
      }
      return found;
    },
  };
}
