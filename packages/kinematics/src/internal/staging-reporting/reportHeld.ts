import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPart,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingHeld,
  IAutoMovieStagingOpponent,
} from "@automovie/interface";

import type { IReportBasis } from "./IReportBasis";
import { addOpponents } from "./addOpponents";
import { findShifts } from "./findShifts";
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
): readonly IAutoMovieStagingAnswer[] {
  const nearest = (
    second: number,
    part: string | null,
  ): IAutoMovieStagingHeld | null => {
    const phases = context.schedule.phases.filter(
      ({ interval }) => interval.start <= second && second <= interval.end,
    );
    const beside: readonly IAutoMovieStagingHeld[] = held.filter((one) =>
      (one.part === undefined || one.part === part) && phases.some(
        ({ interval }) => interval.start <= one.second && one.second <= interval.end,
      ),
    );
    return beside.reduce<IAutoMovieStagingHeld | null>(
      (best, one) => (best === null || Math.abs(one.second - second) < Math.abs(best.second - second)
        ? one
        : best),
      null,
    );
  };
  return answers.map((answer): IAutoMovieStagingAnswer => {
    const { interval, outcome, worst } = answer;
    if (outcome.type !== "nearest" || worst === null) return answer;
    const { remains } = outcome;
    const proof = held.find((one) =>
      one.type === "impossible" && one.reason !== null && one.second === worst &&
      one.part === answer.part && one.remains?.unit === remains.unit &&
      one.remains.value > 0 && one.remains.value <= remains.value);
    const found = proof ?? nearest(worst, answer.part);
    const side: AutoMovieCompilerSide = worst === interval.start && worst < interval.end
      ? "right"
      : "left";
    const reasons: readonly IAutoMovieStagingOpponent[] = found
      ? found.against
      : pressedLimits(context, unknowns, worst, side);
    const against: readonly IAutoMovieStagingOpponent[] = addOpponents(
      reasons,
      findShifts(context, number, interval),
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
