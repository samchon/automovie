import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionMeasuring } from "../../services/AutoMovieKinematicsMotionMeasuring";
import { distinctFindings } from "../finding-placing/distinctFindings";
import { answerWith } from "../staged-answers/answerWith";
import { clipInterval } from "../staged-answers/clipInterval";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureReader } from "./IMeasureReader";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITrack } from "./ITrack";
import { boundSeen } from "./boundSeen";
import { createContext } from "./createContext";
import { memoizeTrack } from "./memoizeTrack";
import { nameStatement } from "./nameStatement";
import { prepareTraceProof } from "./prepareTraceProof";
import { prepareTrack } from "./prepareTrack";
import { resolveDirection } from "./resolveDirection";
import { resolveMeasures } from "./resolveMeasures";
import { sourceMeasure } from "./sourceMeasure";
import { traceSource } from "./traceSource";
import { traceTravel } from "./traceTravel";

/**
 * Write one measure of a statement over an interval of a motion as one curve.
 *
 * What the measure lacks for a while is told, and the curve goes on there with the nearest value
 * that is known. Where nothing bounds the error of the curve between its readings, that is told once.
 */
export function traceMotion(
  props: AutoMovieKinematicsMotionMeasuring.ITraceProps,
  prepared?: IMeasureContext,
): IAutoMovieStagingResult<AutoMovieKinematicsMotionMeasuring.ITraced, AutoMovieKinematicsMotionMeasuring.ITraced | null> {
  const { staging, schedule, motion, statement, measure, tolerance } = props;
  const findings: Finding[] = [];
  const tell = (
    finding: Parameters<typeof stagedFinding>[1],
    severity: Finding["severity"] = "error",
  ): void => {
    findings.push({ ...stagedFinding(PRODUCER, finding), severity });
  };
  const refuse = (
    finding: Parameters<typeof stagedFinding>[1],
  ): IAutoMovieStagingResult<AutoMovieKinematicsMotionMeasuring.ITraced, AutoMovieKinematicsMotionMeasuring.ITraced | null> => {
    const told: readonly Finding[] = distinctFindings([
      ...findings,
      stagedFinding(PRODUCER, finding),
    ]);
    const errors: readonly Finding[] = told.filter(
      ({ severity }) => severity === "error",
    );
    const warnings: readonly Finding[] = told.filter(
      ({ severity }) => severity !== "error",
    );
    return warnings.length === 0
      ? { success: false, value: null, errors }
      : { success: false, value: null, errors, warnings };
  };
  const interval: IAutoMovieMotionInterval = clipInterval(
    props.interval,
    motion.interval,
  );
  const { start, end } = interval;
  if (start === end)
    return refuse({
      kind: "range", segments: ["interval"], value: [props.interval.start, props.interval.end],
      expected: `A time that lasts, from ${motion.interval.start} to ${motion.interval.end} s`,
      reason: "Nothing of the motion lies in the interval, and one instant has no curve.", fix: "Ask for a part of the time that the motion covers, or measure the instant.",
    });
  if (interval !== props.interval)
    tell({
      kind: "range", segments: ["interval"], value: [props.interval.start, props.interval.end],
      expected: `Seconds from ${motion.interval.start} to ${motion.interval.end}, the begin not after the end`,
      reason: `The motion has no state outside of its own seconds. It is read from ${start} to ${end} s.`, fix: "Ask for a part of the time that the motion covers.",
    });

  const resolved: IAutoMovieResolvedStatement | undefined = typeof statement === "number"
    ? staging.statements[statement]
    : statement;
  if (!resolved)
    return refuse({
      kind: "reference", segments: ["statement"], value: statement as number, expected: "The number of a statement of the staging",
      reason: `The staging has ${staging.statements.length} statements.`, fix: "Name one of its statements, or resolve one against it.",
    });
  const reader: IMeasureReader | null = typeof measure === "number"
    ? (resolveMeasures(resolved, schedule.seconds).readers[measure] ?? null)
    : resolveDirection(resolved, measure);
  if (!reader)
    return refuse({
      kind: "reference", segments: ["measure"], value: measure, expected: "A measure that the statement has",
      reason: `The statement "${nameStatement(resolved.address)}" has no such measure.`,
      fix: "Count the measures of the statement from 0 in the order of its declaration, or name a direction of a relation or of a goal of place.",
    });
  const context = prepared ?? createContext(props, null);
  const wantsRate: boolean = hasRate(reader);
  let sharedTrack: ITrack | undefined;
  if (reader.type === "travel" && tolerance !== Infinity) {
    const stated = schedule.seconds[reader.since];
    if (stated !== undefined && stated < end) {
      const begun = Math.max(stated, motion.interval.start);
      const counted = { start: begun, end };
      sharedTrack = memoizeTrack(prepareTrack(context, reader.in, reader.frame, counted));
      const seen = boundSeen(context, reader.in, reader.frame, counted);
      if (seen !== null) {
        const traced = traceTravel(sharedTrack, seen, begun, interval, tolerance, staging.staging.tolerance.time);
        if (traced !== null) return answerWith(traced, findings);
      }
    }
  } else if (reader.type === "rate" && reader.of.type === "travel" && tolerance !== Infinity) {
    const { since, frame, in: seen } = reader.of;
    const begun = schedule.seconds[since];
    if (begun !== undefined && begun < interval.end)
      sharedTrack = memoizeTrack(prepareTrack(context, seen, frame, { start: Math.max(begun, start), end }));
  } else if (wantsRate || (tolerance !== Infinity &&
      (reader.type === "speed" || (reader.type === "rate" && reader.of.type === "rate")))) {
    let base: IMeasureReader = reader;
    while (base.type === "rate") base = base.of;
    if (
      base.type === "distance" ||
      base.type === "angle" ||
      base.type === "speed" ||
      (base.type === "direction" && base.surfaces < 0)
    ) {
      sharedTrack = memoizeTrack(
        base.type === "direction" && base.track
          ? base.track
          : prepareTrack(context, base.from, base.to, interval, base.type === "direction" ? base.along : undefined),
      );
    }
  }
  const read = (one: IMeasureReader): IMeasureSource | null => sourceMeasure(
    context,
    one,
    interval,
    null,
    tolerance,
    sharedTrack,
  );
  const source: IMeasureSource | null = read(reader);
  if (!source)
    return refuse({
      kind: "unsupported", segments: ["measure"], value: measure, expected: "A rate of metres or degrees, or a rate of such a rate",
      reason: "The curves are cubics, so a third rate jumps at each of their knots, and no other measure has a rate.",
      fix: "Ask for the measure itself or for its first or second rate.",
    });

  const rateSource: IMeasureSource | null = wantsRate && !source.piece
    ? read({ type: "rate", of: reader })
    : null;
  const { curve, error, open, unproved } = traceSource(
    source,
    rateSource,
    interval,
    tolerance,
    staging.staging.tolerance.time,
    // Where every error is allowed nothing is left to prove.
    tolerance === Infinity ? undefined : prepareTraceProof(context, reader, source, sharedTrack, interval),
    "refit",
    props.instants,
  );
  if (source.findings) findings.push(...source.findings());
  if (rateSource?.findings) findings.push(...rateSource.findings());
  if (curve === null)
    return refuse({
      kind: "missing", segments: ["measure"], value: measure, expected: "A measure with a value at one second at least",
      reason: `It has none from ${start} to ${end} s: ${[...new Set(open.map(({ missing }) => missing))].join(", ")}.`, fix: "State what is missing, or follow another measure.",
    });
  if (error > tolerance)
    tell(
      {
        kind: "missed",
        segments: ["tolerance"],
        value: error,
        expected: `An observed error of at most ${tolerance} ${source.unit}`,
        reason: `The observed error including measurement uncertainty is bounded by ${error} ${source.unit} at the time resolution of ${staging.staging.tolerance.time} s.${unproved === null ? "" : ` From ${unproved.start} to ${unproved.end} s nothing bounds what lies between the readings, so it can be greater there.`}`,
        fix: "Use a finer time resolution for shorter pieces or refine the measured geometry.",
      },
      "warning",
    );
  // A miss already denies the tolerance to the whole curve, and it names the open time itself.
  else if (unproved !== null)
    tell(
      {
        kind: "undecided",
        segments: ["measure"],
        value: measure,
        expected: `An error of at most ${tolerance} ${source.unit} at every second`,
        reason: `The curve was compared at single seconds, where it is off by at most ${error} ${source.unit}. From ${unproved.start} to ${unproved.end} s nothing bounds all of what lies between them.`,
        fix: "Use a measure with a bounded range or name the instants at which the curve has to take the value of the measure.",
      },
      "warning",
    );
  if (open.length > 0) {
    const missingRanges = new Map<string, { first: number; last: number }>();
    for (let i: number = 0; i < open.length; ++i) {
      const one = open[i]!;
      const existing = missingRanges.get(one.missing);
      if (existing === undefined)
        missingRanges.set(one.missing, { first: one.interval.start, last: one.interval.end });
      else
        existing.last = one.interval.end;
    }
    for (const [missing, range] of missingRanges) {
      tell(
        {
          kind: "missing",
          segments: ["measure"],
          value: measure,
          expected: "A measure with a value at every second",
          reason: `Between ${range.first} and ${range.last} s it has none for a while: ${missing}. The nearest known value is kept there.`,
          fix: "State what is missing, or follow the measure while it exists.",
        },
        "warning",
      );
    }
  }
  return answerWith({ unit: source.unit, values: curve, error }, findings);
}

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;

const PRODUCER: string = "AutoMovieKinematicsMotionMeasuring.trace";

/** Whether the rate of a measure can be read at one second. One more rate of a rate cannot. */
function hasRate(reader: IMeasureReader): boolean {
  const { type } = reader.type === "rate" ? reader.of : reader;
  return type === "distance" ||
    type === "angle" ||
    type === "direction" ||
    type === "coordinate" ||
    ((type === "slip" || type === "travel") &&
    reader.type !== "rate");
}
