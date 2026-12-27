import type {
  AutoMovieStagingReportPart,
  IAutoMovieResolvedReads,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingReport,
  IAutoMovieStagingReportCorrection,
  IAutoMovieStagingReportStatement,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { findDeclared } from "../condition-judging/findDeclared";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { createContext } from "../motion-measuring/createContext";
import { sameAddress } from "../motion-measuring/sameAddress";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { prepareInstants } from "./prepareInstants";
import { prepareRanges } from "./prepareRanges";
import type { IReportBasis } from "./IReportBasis";
import { prepareStatementsAt } from "./prepareStatementsAt";
import { reportAssumed } from "./reportAssumed";
import { reportComfort } from "./reportComfort";
import { reportCorrections } from "./reportCorrections";
import { reportHeld } from "./reportHeld";
import { reportLimits } from "./reportLimits";
import { reportPairs } from "./reportPairs";
import { reportRemoved } from "./reportRemoved";
import { reportStatement } from "./reportStatement";
import { reportUnread } from "./reportUnread";
import { untestedAnswer } from "./untestedAnswer";

/**
 * Read a finished motion again and tell of each statement, each limit, each pair and each
 * correction what it shows.
 *
 * Nothing that is handed on changes a number. It names causes and decisions, and what the work
 * before could not test where nothing here tests it either. A part that the staging does not
 * ask for is not worked out.
 */
export function reportStaging(
  props: AutoMovieKinematicsStagingReporting.IProps,
): IAutoMovieStagingResult<IAutoMovieStagingReport> {
  const { assumed, held, laid, masses, measured = [], motion, rounds, schedule, staging, tracks = [], untested, violations = [], wanted = [] } = props;
  const { id, report: asked = [] } = staging.staging;
  const isAsked = (part: AutoMovieStagingReportPart): boolean => asked.includes(
    part,
  );
  if (motion.staging !== id)
    return {
      success: false,
      value: null,
      errors: [stagedFinding("AutoMovieKinematicsStagingReporting.report", {
        kind: "reference",
        segments: ["motion", "staging"],
        value: motion.staging,
        expected: `The staging "${id}"`,
        reason: `The motion belongs to the staging "${motion.staging}" and not to "${id}".`,
        fix: "Give the motion of this staging, or the staging of this motion.",
      })],
    };
  let reads: IAutoMovieResolvedReads;
  if (props.reads !== undefined) {
    reads = props.reads;
  } else {
    const read: IAutoMovieStagingResult<IAutoMovieResolvedReads> = AutoMovieKinematicsStatementReads.find(
      { staging },
    );
    if (!read.success) return read;
    reads = read.value;
  }
  const context: IMeasureContext = {
    ...createContext({ staging, schedule, motion, tracks }, laid),
    ...(props.ranges && { ranges: prepareRanges(props.ranges) }),
  };
  const basis: IReportBasis = {
    context, reads, masses, held, wanted,
    instants: prepareInstants(context, props.missedEvents),
    ...(props.missedEvents && { missedEvents: props.missedEvents }),
  };
  const corrections: readonly IAutoMovieStagingReportCorrection[] | null = isAsked("corrections")
    ? reportCorrections(basis, reads)
    : null;
  const removed: ReturnType<typeof reportRemoved> = isAsked("removed")
    ? reportRemoved(context, props)
    : new Map();
  const statementsAt: ReturnType<typeof prepareStatementsAt> = prepareStatementsAt(context);
  const statements: readonly IAutoMovieStagingReportStatement[] = staging.statements.map(
    ({ address, location, statement }, number) => {
      const found: readonly IAutoMovieStagingAnswer[] = reportHeld(
        basis,
        number,
        reads.statements[number]!.unknowns,
        reportStatement(basis, number),
      );
      const missing: string | null = removed.get(number)?.missing ?? null;
      const own: readonly IAutoMovieStagingAnswer[] = missing === null
        ? found
        : [...found, untestedAnswer(motion.interval, "removed", missing)];
      const handed: readonly IAutoMovieStagingAnswer[] = untested.flatMap(
        ({ interval, missing: lacks, of }) =>
          of.type === "statement" && sameAddress(of.statement, address)
            ? [untestedAnswer(interval, null, lacks)]
            : [],
      );
      const declared: IAutoMovieStagingStatement | null = findDeclared(
        staging.staging.statements,
        address.path,
      );
      return {
        statement: address,
        location,
        ...((statement.type === "goal" || statement.type === "condition") && !statement.required && { wish: true }),
        answers: own.length > 0 ? own : handed,
        unread: declared === null ? [] : reportUnread(declared),
        assumed: reportAssumed(
          context,
          number,
          reads,
          corrections ?? [],
          assumed.filter(({ statement }) => statement === number).map(
            ({ what }) => what,
          ),
          statementsAt,
        ),
        removed: removed.get(number)?.removed ?? null,
      };
    },
  );
  return {
    success: true,
    value: {
      type: "staging-report",
      staging: id,
      motion: motion.digest,
      asked,
      statements,
      corrections,
      limits: reportLimits(basis, { untested, violations }, isAsked("effort")),
      pairs: reportPairs(context, isAsked("near"), measured),
      comfort: isAsked("comfort") ? reportComfort(context) : null,
      rounds: [...rounds].sort((a, b) => a.interval.start - b.interval.start),
    },
  };
}
