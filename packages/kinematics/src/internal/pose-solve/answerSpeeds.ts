import type { IAutoMovieQuantity } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { lengthOf } from "../least-work/lengthOf";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IPoseProblem } from "./IPoseProblem";
import type { IRateRow } from "./IRateRow";
import { rankRates } from "./rankRates";
import { readOpponents } from "./readOpponents";

/**
 * Tell for each wanted speed what the rates of a finished pose lack of it.
 *
 * The three directions of a velocity are one wish, and what they lack is a length. A miss is
 * asked once more alone, while the pose, all stronger wishes and the others of its own rank
 * keep what they have, and what presses then is what held it back.
 */
export function answerSpeeds(
  { speeds, findings }: IPoseProblem,
  asked: readonly (readonly IRateRow[])[],
  weights: Float64Array,
  rates: Float64Array,
): readonly AutoMovieKinematicsPoseSolve.IAnswer[] {
  const valueOf = ({ change }: IRateRow): number => change.reduce(
    (sum: number, share: number, unknown: number): number => sum + share * rates[unknown]!,
    0,
  );
  const answers: AutoMovieKinematicsPoseSolve.IAnswer[] = [];
  for (const speed of speeds) {
    if (!speed.wished) continue;
    const rank: number = asked.findIndex((rows) =>
      rows.some((row) => row.speed === speed),
    );
    if (rank < 0) continue;
    const wish: readonly IRateRow[] = asked[rank]!.filter(
      (row) => row.speed === speed,
    );
    const lacks: number = lengthOf(
      wish.map((row: IRateRow): number => Math.max(row.least - valueOf(row), valueOf(row) - row.most, 0)),
    );
    const remains: IAutoMovieQuantity = {
      value: lacks * speed.tolerance,
      unit: speed.unit,
    };
    const { statement, part } = speed;
    if (lacks <= 1) {
      answers.push({
        statement,
        pair: -1,
        part,
        outcome: { type: "met", remains, by: "samples" },
      });
      continue;
    }
    const keep = (row: IRateRow): IRateRow => ({
      ...row,
      least: Math.min(row.least, valueOf(row)),
      most: Math.max(row.most, valueOf(row)),
    });
    const stronger: readonly (readonly IRateRow[])[] = [...asked.slice(0, rank), asked[rank]!.filter((
      row,
    ) => row.speed !== speed)].map(
      (rows) => rows.map(keep),
    );
    const program = takeStaged(
      rankRates([...stronger, wish], weights, rates),
      findings,
    );
    answers.push({
      statement,
      pair: -1,
      part,
      outcome: {
        type: "nearest",
        remains,
        against: program === null
          ? []
          : readOpponents(stronger, program, weights),
      },
    });
  }
  return answers;
}
