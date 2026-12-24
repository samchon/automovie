import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagingAnswer,
} from "@automovie/interface";

import { judgePredicate } from "../condition-judging/judgePredicate";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IAskedMeasure } from "./IAskedMeasure";
import { writeAnswers } from "./writeAnswers";

/**
 * Judge one part of a statement, whose measures all have to keep their bounds.
 *
 * The one that is missed most, each by its own tolerance, gives the number. No mean of two of
 * them is formed.
 *
 * @param interval Seconds inside the motion. Equal ends ask for one instant from `side`.
 */
export function askMeasures(
  context: IMeasureContext,
  part: string | null,
  asked: readonly IAskedMeasure[],
  interval: IAutoMovieMotionInterval,
  side: AutoMovieCompilerSide,
): readonly IAutoMovieStagingAnswer[] {
  const { windows } = judgePredicate({
    context,
    interval,
    side,
    readers: asked.map(({ reader }) => reader),
    predicate: {
      type: "all",
      of: asked.map(({ bounds, tolerance }, measure) => ({
        type: "within",
        measure,
        bounds,
        stated: {},
        tolerance,
        holds: true,
      })),
    },
    first: false,
    given: () => false,
  });
  return writeAnswers(part, windows);
}
