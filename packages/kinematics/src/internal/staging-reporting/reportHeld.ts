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
 * The solve that is nearest in time within the same phase tells it. It never changes whether
 * something was reached or by how much is missing, because only the motion tells that. Where
 * no solve speaks, the ends of ranges at which the joints of the statement stand are named.
 *
 * @param unknowns The coordinates that move what the statement compares.
 */
export function reportHeld(
  { context, held }: IReportBasis,
  number: number,
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
  answers: readonly IAutoMovieStagingAnswer[],
): readonly IAutoMovieStagingAnswer[] {
  const own: readonly IAutoMovieStagingHeld[] = held.filter(
    ({ statement }) => statement === number,
  );
  const nearest = (second: number): IAutoMovieStagingHeld | null => {
    const phases = context.schedule.phases.filter(
      ({ interval }) => interval.start <= second && second <= interval.end,
    );
    const beside: readonly IAutoMovieStagingHeld[] = own.filter((one) =>
      phases.some(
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
    const found: IAutoMovieStagingHeld | null = nearest(worst);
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
    const { remains } = outcome;
    return found?.type === "impossible" && found.reason !== null
      ? {
          ...answer,
          outcome: {
            type: "impossible",
            remains,
            against,
            reason: found.reason,
          },
        }
      : { ...answer, outcome: { type: "nearest", remains, against } };
  });
}
