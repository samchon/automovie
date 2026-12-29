import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPart,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingOpponent,
} from "@automovie/interface";

import type { IReportBasis } from "./IReportBasis";
import { addOpponents } from "./addOpponents";
import { prepareHeld } from "./prepareHeld";
import { prepareShifts } from "./prepareShifts";
import { pressedLimits } from "./pressedLimits";

/**
 * Name what held each missed answer of a statement back.
 *
 * A nearby solve in the same phase can explain a miss. Only a proof for that part
 * at its worst second supplies a lower bound. Where
 * no solve speaks, the ends of ranges at which the joints of the statement stand are named.
 *
 * @param unknowns The coordinates that move what the statement compares.
 */
export function reportHeld(
  { context, held }: Pick<IReportBasis, "context" | "held">,
  number: number,
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
  answers: readonly IAutoMovieStagingAnswer[],
  shifts: ReturnType<typeof prepareShifts> = prepareShifts(context),
): readonly IAutoMovieStagingAnswer[] {
  let lookup: ReturnType<typeof prepareHeld> | undefined;
  return answers.map((answer): IAutoMovieStagingAnswer => {
    const { interval, outcome, worst } = answer;
    if (outcome.type !== "nearest" || worst === null) return answer;
    const { remains } = outcome;
    lookup ??= prepareHeld(context.schedule.phases, held);
    const { proof, found } = lookup(worst, answer.part, remains);
    const side: AutoMovieCompilerSide = worst === interval.start && worst < interval.end
      ? "right"
      : "left";
    const reasons: readonly IAutoMovieStagingOpponent[] = found
      // A retained solve can still name the previous reading's occurrences.
      // Give each opponent the address shared by this report, including its pass.
      ? found.against.map((one): IAutoMovieStagingOpponent => {
          if (one.type !== "statement") return one;
          const address = context.staging.statements[context.statementAt(one.statement)]?.address;
          return !address || address === one.statement ? one : { ...one, statement: address };
        })
      : pressedLimits(context, unknowns, worst, side);
    const against: readonly IAutoMovieStagingOpponent[] = addOpponents(
      reasons,
      shifts(number, interval),
    );
    return proof !== undefined
      ? {
          ...answer,
          outcome: {
            type: "impossible",
            remains: proof.remains!,
            against,
            reason: proof.reason!,
          },
        }
      : { ...answer, outcome: { type: "nearest", remains, against } };
  });
}
