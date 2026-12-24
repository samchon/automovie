import type {
  AutoMovieStagingFindingKind,
  AutoMovieStagingUnit,
  IAutoMovieCompilerRegistry,
  IAutoMovieMeasured,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionMeasuring } from "../../services/AutoMovieKinematicsMotionMeasuring";
import { judgeFinding } from "../condition-judging/judgeFinding";
import type { IMeasureBounds } from "./IMeasureBounds";
import type { IMeasureQuestion } from "./IMeasureQuestion";
import type { IMeasureReader } from "./IMeasureReader";
import type { IMeasureSource } from "./IMeasureSource";
import type { IMeasureSpan } from "./IMeasureSpan";
import type { IStatementMeasures } from "./IStatementMeasures";
import { createContext } from "./createContext";
import { joinSpans } from "./joinSpans";
import { nameStatement } from "./nameStatement";
import { questionBounds } from "./questionBounds";
import { resolveDirection } from "./resolveDirection";
import { resolveMeasures } from "./resolveMeasures";
import { sourceMeasure } from "./sourceMeasure";
import { spanMeasure } from "./spanMeasure";

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;

const PRODUCER: string = "AutoMovieKinematicsMotionMeasuring.measure";

/**
 * Bound one measure of a statement over an interval of a motion.
 *
 * A fault of the question is refused. What the rigs or the motion leave open is an unknown
 * span, so a caller can tell both apart.
 */
export function measureMotion(props: AutoMovieKinematicsMotionMeasuring.IProps): IAutoMovieStagingResult<IAutoMovieMeasured> {
  const { staging, schedule, motion, statement, measure, interval, side, question, resolution } = props;
  const errors: Finding[] = [];
  const refuse = (finding: Parameters<typeof judgeFinding>[1]): void => {
    errors.push(judgeFinding(PRODUCER, finding));
  };
  const { start, end } = motion.interval;
  if (!(interval.start >= start && interval.start <= interval.end && interval.end <= end))
    refuse({
      kind: "range", segments: ["interval"], value: [interval.start, interval.end],
      expected: `Seconds from ${start} to ${end}, the begin not after the end`,
      reason: "The motion has no state outside of its own seconds.",
      fix: "Ask for a part of the time that the motion covers.",
    });
  if (!(resolution > 0))
    refuse({
      kind: "range", segments: ["resolution"], value: resolution, expected: "A number above 0",
      reason: "A span is halved until its values lie as near to each other as the resolution.",
      fix: "State the width of a span that is fine enough, in the unit of the measure.",
    });

  const resolved: IAutoMovieResolvedStatement | undefined = typeof statement === "number" ? staging.statements[statement] : statement;
  if (!resolved) {
    refuse({
      kind: "reference", segments: ["statement"], value: typeof statement === "number" ? statement : null, expected: "The number of a statement of the staging",
      reason: `The staging has ${staging.statements.length} statements.`,
      fix: "Name one of its statements, or resolve one against it.",
    });
    return { success: false, value: null, errors };
  }
  const measures: IStatementMeasures = resolveMeasures(resolved, schedule.seconds);
  const reader: IMeasureReader | null = typeof measure === "number" ? (measures.readers[measure] ?? null) : resolveDirection(resolved, measure);
  if (!reader) {
    refuse({
      kind: "reference", segments: ["measure"], value: measure,
      expected: typeof measure === "number" ? `A number below ${measures.readers.length}` : "A statement about two frames",
      reason: `The statement "${nameStatement(resolved.address)}" has no such measure.`,
      fix: "Count the measures of the statement from 0 in the order of its declaration, or name a direction of a relation or of a goal of place.",
    });
    return { success: false, value: null, errors };
  }
  const bounds: IMeasureBounds | null = question && questionBounds(measures, measure, question.within);
  if (question && !bounds)
    refuse({
      kind: "unsupported", segments: ["question", "within"], value: measure,
      expected: "Numbers, or the bounds that the statement itself states for this measure",
      reason: "The keys of a bound stand at moments that only the statement of the bound has found.",
      fix: "Ask with the bounds of the statement, or resolve a statement with these bounds.",
    });
  if (errors.length > 0) return { success: false, value: null, errors };

  const asked: IMeasureQuestion | null = question && bounds && { ...bounds, tolerance: question.tolerance };
  const source: IMeasureSource | null = sourceMeasure(createContext(props, null), reader, interval, asked, resolution);
  if (!source) {
    refuse({
      kind: "unsupported", segments: ["measure"], value: measure,
      expected: "A rate of metres or degrees, or a rate of such a rate",
      reason: "The curves are cubics, so a third rate jumps at each of their knots, and no other measure has a rate.",
      fix: "Ask for the measure itself or for its first or second rate.",
    });
    return { success: false, value: null, errors };
  }
  const spans: readonly IMeasureSpan[] = spanMeasure(source, interval, side, asked, resolution, staging.staging.tolerance.time);
  return { success: true, value: writeMeasured(source.unit, asked ? joinSpans(spans) : spans) };
}

function writeMeasured(unit: AutoMovieStagingUnit, spans: readonly IMeasureSpan[]): IAutoMovieMeasured {
  return {
    unit,
    spans: spans.map(({ interval, value }) => {
      if (value.type === "open") return { type: "unknown", interval, missing: value.missing };
      const { least, most, first, last, by } = value;
      return { type: "known", interval, least, most, first, last, by };
    }),
  };
}
