import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagingAnswer,
} from "@automovie/interface";

import { judgeLeaves } from "../condition-judging/judgeLeaves";
import { judgeSource } from "../condition-judging/judgeSource";
import type { ISourceQuestion } from "./ISourceQuestion";
import { writeAnswers } from "./writeAnswers";

/**
 * Judge prepared measures by their bounds.
 *
 * @param any Whether one of them is enough. Else all of them have to be kept.
 * @param side From which side one instant is read.
 * @param time The tolerance of time.
 * @param every Whether every second has to keep them, as with a limit, so that a miss counts however
 * short it is. Where one of several is enough, each may miss while another holds.
 */
export function answerSources(
  part: string | null,
  asked: readonly ISourceQuestion[],
  any: boolean,
  interval: IAutoMovieMotionInterval,
  side: AutoMovieCompilerSide,
  time: number,
  every: boolean = false,
): readonly IAutoMovieStagingAnswer[] {
  const { windows } = judgeLeaves({
    predicate: {
      type: any ? "any" : "all",
      of: asked.map(({ question: { least, most, tolerance } }, measure) => ({
        type: "within",
        measure,
        bounds: { least, most },
        stated: {},
        tolerance,
        holds: true,
      })),
    },
    leaves: asked.map((one, measure) =>
      judgeSource({
        ...one,
        measure,
        cost: measure,
        follows: false,
        side,
        time,
        every: every && !any,
      }),
    ),
    interval,
    first: false,
    time,
  });
  return writeAnswers(part, windows);
}
