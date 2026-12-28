import type {
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAnswer,
} from "@automovie/interface";

import { judgePredicate } from "../condition-judging/judgePredicate";
import { resolveMeasures } from "../motion-measuring/resolveMeasures";
import type { IReportBasis } from "./IReportBasis";
import { answerCoupling } from "./answerCoupling";
import { answerGoal } from "./answerGoal";
import { answerInstant } from "./answerInstant";
import { answerKeys } from "./answerKeys";
import { answerPath } from "./answerPath";
import { answerRelation } from "./answerRelation";
import { askedTime } from "./askedTime";
import { untestedAnswer } from "./untestedAnswer";
import { writeAnswers } from "./writeAnswers";

/**
 * Tell what the finished motion shows of one statement.
 *
 * A statement that asks nothing has no answer. What two groups of solids did to each other
 * stands with the pairs, and what a base lost stands with the corrections.
 */
export function reportStatement(
  basis: IReportBasis,
  number: number,
): readonly IAutoMovieStagingAnswer[] {
  const { context } = basis;
  const resolved: IAutoMovieResolvedStatement = context.staging.statements[number]!;
  switch (resolved.statement.type) {
    case "instant":
      return answerInstant(basis, number);
    case "relation":
      return answerRelation(basis, number);
    case "coupling":
      return answerCoupling(basis, number);
    case "goal":
      return answerGoal(basis, number);
    case "path":
      return answerPath(basis, number);
    case "keys":
      return answerKeys(basis, number);
    case "condition": {
      const time = askedTime(context, resolved);
      if (typeof time === "string")
        return [untestedAnswer(context.motion.interval, null, time)];
      const { predicate, readers } = resolveMeasures(
        resolved,
        context.schedule.seconds,
      );
      const { interval, side } = time;
      return writeAnswers(
        null,
        judgePredicate({ context, readers, predicate: predicate!, interval, side, first: false, given: () => false }).windows,
      );
    }
    case "addition":
    case "base":
    case "cut":
    case "influence":
    case "lock":
    case "manner":
    case "meeting":
    case "release":
    case "replace":
    case "set":
    case "shape":
      return [];
  }
}
