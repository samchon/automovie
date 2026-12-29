import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieJudgement,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsConditionJudging } from "../../services/AutoMovieKinematicsConditionJudging";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { createContext } from "../motion-measuring/createContext";
import { nameStatement } from "../motion-measuring/nameStatement";
import { resolveMeasures } from "../motion-measuring/resolveMeasures";
import { answerWith } from "../staged-answers/answerWith";
import { clipInterval } from "../staged-answers/clipInterval";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { judgePredicate } from "./judgePredicate";
import { readMoment } from "./readMoment";

/**
 * Judge the predicate of a condition or of an event over an interval of a motion.
 *
 * A statement without a predicate is untested over the whole interval.
 */
export function judgeCondition(
  props: AutoMovieKinematicsConditionJudging.IProps,
  contextOf?: (props: AutoMovieKinematicsConditionJudging.IProps) => IMeasureContext,
): IAutoMovieStagingResult<IAutoMovieJudgement, IAutoMovieJudgement> {
  const { staging, schedule, motion, statement, side, first } = props;
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const { start, end } = motion.interval;
  const interval: IAutoMovieMotionInterval = clipInterval(
    props.interval,
    motion.interval,
  );
  if (interval !== props.interval)
    errors.push(stagedFinding(PRODUCER, {
      kind: "range", segments: ["interval"], value: [props.interval.start, props.interval.end],
      expected: `Seconds from ${start} to ${end}, the begin not after the end`,
      reason: `The motion has no state outside of its own seconds. It is judged from ${interval.start} to ${interval.end} s.`,
      fix: "Ask for a part of the time that the motion covers.",
    }));
  const resolved: IAutoMovieResolvedStatement | undefined = typeof statement === "number"
    ? staging.statements[statement]
    : statement;
  const measures = resolved
    ? resolveMeasures(resolved, schedule.seconds)
    : null;
  if (!resolved || !measures?.predicate) {
    errors.push(
      stagedFinding(PRODUCER, {
        kind: "reference",
        segments: ["statement"],
        value: typeof statement === "number"
          ? statement
          : nameStatement(statement.address),
        expected: "A condition, or an instant that waits for a predicate",
        reason: "The statement asks nothing that is true or false.",
        fix: "Name a condition or an event of the staging, or resolve one against it.",
      }),
    );
    return answerWith(
      {
        windows: [
          {
            interval,
            outcome: {
              type: "untested",
              missing: "a predicate of the statement",
            },
            measure: null,
            worst: null,
          },
        ],
        first: null,
      },
      errors,
    );
  }

  const context: IMeasureContext = contextOf ? contextOf(props) : createContext(props, null);
  const isLeft: boolean = interval.start === interval.end && side === "left";
  const judged: IAutoMovieJudgement = judgePredicate({
    context,
    interval,
    first,
    readers: measures.readers,
    predicate: measures.predicate,
    side: isLeft ? "left" : "right",
    given: isLeft
      ? readMoment(context, resolved, measures.readers, interval.start)
      : () => false,
  });
  const open: IAutoMovieJudgement.IWindow | undefined = judged.first === null
    ? undefined
    : judged.windows.find(
        ({ interval: { start: begin }, outcome: { type } }) => begin < judged.first! && (type === "undecided" || type === "untested"),
      );
  if (open)
    errors.push(stagedFinding(PRODUCER, {
      kind: "undecided", segments: ["statement"], value: [open.interval.start, open.interval.end],
      expected: "An answer for all the time before the first second",
      reason: `${nameStatement(resolved.address)} is true for certain from ${judged.first} s on. From ${open.interval.start} to ${open.interval.end} s nobody can tell, so it may have come true there already.`,
      fix: "State what the measure lacks there, or let the event wait from a later moment.",
    }));
  return answerWith(judged, errors);
}

const PRODUCER: string = "AutoMovieKinematicsConditionJudging.judge";
