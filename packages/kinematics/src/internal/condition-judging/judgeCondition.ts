import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieJudgement,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsConditionJudging } from "../../services/AutoMovieKinematicsConditionJudging";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { createContext } from "../motion-measuring/createContext";
import { nameStatement } from "../motion-measuring/nameStatement";
import { resolveMeasures } from "../motion-measuring/resolveMeasures";
import { judgeFinding } from "./judgeFinding";
import { judgePredicate } from "./judgePredicate";
import { readMoment } from "./readMoment";

const PRODUCER: string = "AutoMovieKinematicsConditionJudging.judge";

/** Judge the predicate of a condition or of an event over an interval of a motion. */
export function judgeCondition(props: AutoMovieKinematicsConditionJudging.IProps): IAutoMovieStagingResult<IAutoMovieJudgement> {
  const { staging, schedule, motion, statement, interval, side, first } = props;
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const { start, end } = motion.interval;
  if (!(interval.start >= start && interval.start <= interval.end && interval.end <= end))
    errors.push(judgeFinding(PRODUCER, {
      kind: "range", segments: ["interval"], value: [interval.start, interval.end],
      expected: `Seconds from ${start} to ${end}, the begin not after the end`,
      reason: "The motion has no state outside of its own seconds.",
      fix: "Ask for a part of the time that the motion covers.",
    }));
  const resolved: IAutoMovieResolvedStatement | undefined = typeof statement === "number" ? staging.statements[statement] : statement;
  const measures = resolved ? resolveMeasures(resolved, schedule.seconds) : null;
  if (!resolved || !measures?.predicate)
    errors.push(judgeFinding(PRODUCER, {
      kind: "reference", segments: ["statement"], value: typeof statement === "number" ? statement : nameStatement(statement.address),
      expected: "A condition, or an instant that waits for a predicate",
      reason: "The statement asks nothing that is true or false.",
      fix: "Name a condition or an event of the staging, or resolve one against it.",
    }));
  if (errors.length > 0 || !resolved || !measures?.predicate) return { success: false, value: null, errors };

  const context: IMeasureContext = createContext({ staging, schedule, motion }, null);
  const isLeft: boolean = interval.start === interval.end && side === "left";
  return {
    success: true,
    value: judgePredicate({
      context, interval, first,
      readers: measures.readers, predicate: measures.predicate,
      side: isLeft ? "left" : "right",
      given: isLeft ? readMoment(context, resolved, measures.readers, interval.start) : () => false,
    }),
  };
}
