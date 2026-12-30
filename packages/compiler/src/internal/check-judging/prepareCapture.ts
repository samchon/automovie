import { AutoMovieGeometryCaptureRecord } from "@automovie/geometry";
import type { IAutoMovieCaptureObservationError } from "@automovie/interface";

import type { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";

/** Keep one observation while the caller reads the selected stills. */
export function prepareCapture(
  props: AutoMovieCompilerCheckJudging.ICaptureRequest,
): AutoMovieCompilerCheckJudging.IPreparedCapture {
  const { check, record } = props;
  const coverage = AutoMovieGeometryCaptureRecord.prepareCoverage(record, check);
  return {
    stills: coverage.stills,
    judge(digests) {
      const outcome = coverage.type === "settled" ? coverage.outcome : coverage.evaluate(digests);
      return { state: outcome.state, message: describe(outcome), evidence: check.record };
    },
  };

  function describe(
    outcome: AutoMovieGeometryCaptureRecord.ICoverageSettledOutcome | AutoMovieGeometryCaptureRecord.ICoverageEvaluation,
  ): string {
    if (outcome.state === "passed")
      return `${outcome.observed} requested ${outcome.observed === 1 ? "sample" : "samples"} checked.`;
    switch (outcome.reason) {
      case "observation-error":
        return outcome.errors.map(describeObservationError).join("\n");
      case "other-subject":
        return OTHER_SUBJECT;
      case "mixed-view-or-pass":
        return `Capture the selected interval through only ${check.view} / ${check.pass}; this audit combines other views or passes.`;
      case "no-samples":
        return "The requested samples were not captured.";
      case "draw-failed":
        return "A selected capture cell failed to draw.";
      case "incomplete-stills":
        return `Only ${outcome.observed}/${outcome.expected} requested samples have checked coverage and matching stills. Recapture the requested samples.`;
      case "confirmed-episode":
        return outcome.message;
      case "overlapping-episode":
        return "Retake the finding's interval to separate possible or neighboring defects.";
      case "unmatched-coverage":
        return "The comparison lacks coverage of an error affecting this selection. Capture both affected intervals.";
    }
  }
}

function describeObservationError(
  { cause, reason }: IAutoMovieCaptureObservationError,
): string {
  switch (cause) {
    case "missing":
      return "Run the scoped capture to write its record.";
    case "unfinished":
      return "The capture has not finished.";
    case "malformed":
      return OTHER_SUBJECT;
    default:
      return reason;
  }
}

const OTHER_SUBJECT: string =
  "Capture the selected subject with its diagnostic enabled.";
