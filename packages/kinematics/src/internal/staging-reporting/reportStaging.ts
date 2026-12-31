import type {
  AutoMovieStagingReportPart,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedReads,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingAssumed,
  IAutoMovieStagingHeld,
  IAutoMovieStagingReport,
  IAutoMovieStagingReportCorrection,
  IAutoMovieStagingReportStatement,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { findDeclared } from "../condition-judging/findDeclared";
import { distinctFindings } from "../finding-placing/distinctFindings";
import { statementInterval } from "../least-work/statementInterval";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { createContext } from "../motion-measuring/createContext";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { addressKey } from "../staging-reading/addressKey";
import type { IReportBasis } from "./IReportBasis";
import { prepareGrowth } from "./prepareGrowth";
import { prepareInstants } from "./prepareInstants";
import { prepareRanges } from "./prepareRanges";
import { prepareShifts } from "./prepareShifts";
import { prepareStatementsAt } from "./prepareStatementsAt";
import { reportAssumed } from "./reportAssumed";
import { reportComfort } from "./reportComfort";
import { reportCorrections } from "./reportCorrections";
import { reportHeld } from "./reportHeld";
import { reportLimits } from "./reportLimits";
import { reportPairs } from "./reportPairs";
import { reportRemoved } from "./reportRemoved";
import { reportSamples } from "./reportSamples";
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
 *
 * @param work Charged before every row and reading of this report. It changes no answer.
 */
export function reportStaging(
  props: AutoMovieKinematicsStagingReporting.IProps,
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<IAutoMovieStagingReport> {
  const { assumed, held, laid, masses, measured = [], motion, rounds, schedule, staging, tracks = [], untested, violations = [], wanted = [] } = props;
  const { id, report: asked = [] } = staging.staging;
  const askedSet: ReadonlySet<AutoMovieStagingReportPart> | null = asked.length > 0 ? new Set(asked) : null;
  const isAsked = (part: AutoMovieStagingReportPart): boolean => askedSet !== null && askedSet.has(part);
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
  const context: IMeasureContext = createContext({ staging, schedule, motion, tracks }, laid);
  // Spreading the context would read both lazy lists before any measure asks.
  if (work) Object.assign(context, { work });
  if (props.ranges) Object.assign(context, { ranges: prepareRanges(props.ranges) });
  const basis: IReportBasis = {
    context,
    reads,
    masses,
    held,
    wanted,
    instants: prepareInstants(context, props.missedEvents),
    ...(props.missedEvents && { missedEvents: props.missedEvents }),
  };
  const correctionReuse =
    props.previousCorrections === undefined && props.onCorrections === undefined
      ? undefined
      : {
          ...(props.previousCorrections === undefined
            ? {}
            : { from: props.previousCorrections }),
          ...(props.onCorrections === undefined
            ? {}
            : { into: props.onCorrections }),
        };
  const corrections: readonly IAutoMovieStagingReportCorrection[] | null = isAsked(
    "corrections",
  )
    ? reportCorrections(basis, reads, undefined, correctionReuse)
    : null;
  const declaredAt = findDeclared(staging.staging.statements);
  const decisions: IAutoMovieStagingAssumed[][] = [];
  const obstacles: IAutoMovieStagingHeld[][] = [];
  const unanswered = new Map<string, IAutoMovieStagingAnswer[]>();
  for (const { statement, what } of assumed)
    (decisions[statement] ??= []).push(what);
  for (const one of held) (obstacles[one.statement] ??= []).push(one);
  for (const { interval, missing, of, local } of untested) {
    if (of.type !== "statement") continue;
    const key = addressKey(of.statement);
    let own = unanswered.get(key);
    if (!own) unanswered.set(key, (own = []));
    own.push(untestedAnswer(interval, null, missing, local));
  }
  // Even without the detailed correction report, a base can owe its
  // growth time to the solver. Compare just those bodies to their bases.
  const implicit = new Map<number, IAutoMovieMotionInterval[]>();
  if (corrections === null && laid && laid !== motion)
    for (const resolved of staging.statements) {
      const { statement, bodies } = resolved;
      if (statement.type !== "base" || statement.correction?.fade !== undefined) continue;
      const interval = statementInterval(resolved, schedule);
      if (!interval) continue;
      const body = bodies[0]!;
      const windows = implicit.get(body);
      if (windows) windows.push(interval);
      else implicit.set(body, [interval]);
    }
  const changed = corrections ??
    (implicit.size ? reportCorrections(basis, reads, implicit, correctionReuse) : []);
  const growth = prepareGrowth(context, reads, changed);
  const shifts = prepareShifts(context);
  const removed: ReturnType<typeof reportRemoved> = isAsked("removed")
    ? reportRemoved(context, props)
    : new Map();
  const statementsAt: ReturnType<typeof prepareStatementsAt> = prepareStatementsAt(
    context,
  );
  const empty = held.length ? { ...basis, held: [] } : basis;
  const statements: readonly IAutoMovieStagingReportStatement[] = staging.statements.map(
    ({ address, location, statement }, number) => {
      work?.debit("operations");
      const local = obstacles[number] ? { ...basis, held: obstacles[number]! } : empty;
      const found: readonly IAutoMovieStagingAnswer[] = reportHeld(
        local,
        number,
        reads.statements[number]!.unknowns,
        reportStatement(local, number),
        shifts,
      );
      const missing: string | null = removed.get(number)?.missing ?? null;
      const own: readonly IAutoMovieStagingAnswer[] = missing === null
        ? found
        : [...found, untestedAnswer(motion.interval, "removed", missing)];
      const declared: IAutoMovieStagingStatement | null = declaredAt(address);
      return {
        statement: address,
        location,
        ...((statement.type === "goal" || statement.type === "condition") && !statement.required && { wish: true }),
        answers: own.length > 0
          ? own
          : unanswered.size
            ? (unanswered.get(addressKey(address)) ?? [])
            : [],
        unread: declared === null ? [] : reportUnread(declared),
        assumed: reportAssumed(
          context,
          number,
          reads,
          growth,
          decisions[number] ?? [],
          statementsAt,
        ),
        removed: removed.get(number)?.removed ?? null,
      };
    },
  );
  const pairFindings: StagedFinding[] = [];
  const passages: NonNullable<Parameters<typeof reportPairs>[4]> = new Map();
  const pairs = reportPairs(context, isAsked("near"), measured, pairFindings, passages);
  const warnings = pairFindings.length === 0
    ? undefined
    : distinctFindings(pairFindings.map((finding) =>
        finding.severity === "error" ? { ...finding, severity: "warning" as const } : finding));
  return {
    success: true,
    value: {
      type: "staging-report",
      staging: id,
      motion: motion.digest,
      asked,
      ...(asked.some((part) => typeof part === "object") && { samples: reportSamples(context, asked) }),
      statements,
      corrections,
      limits: reportLimits(basis, { untested, violations }, isAsked("effort"), passages),
      pairs,
      comfort: isAsked("comfort") ? reportComfort(context) : null,
      rounds: [...rounds].sort((a, b) => a.interval.start - b.interval.start),
    },
    ...(warnings !== undefined && { warnings }),
  };
}
