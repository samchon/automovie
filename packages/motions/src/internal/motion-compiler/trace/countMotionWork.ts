import type { IAutoMovieMotionOccurrence } from "@automovie/interface";

import type { IMotionCounter } from "./IMotionCounter";
import type { MotionTrace } from "./MotionTrace";

/** Keep diagnostic addresses independent of both the output and later reads. */
export function countMotionWork(
  trace: MotionTrace,
  generation: number,
  occurrence: IAutoMovieMotionOccurrence,
  work: IMotionCounter["work"],
): void {
  const { root, path, iterations }: IAutoMovieMotionOccurrence = occurrence;
  const slot: number = path.at(-1)!;
  trace({
    type: "counter",
    work,
    generation,
    slot,
    execution: {
      root,
      path: [...path],
      iterations: [...iterations],
      consumer: slot,
      attempt: 0,
      stage: work === "prepare" ? "binding" : "sample",
    },
  });
}
