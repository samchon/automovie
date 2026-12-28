import { AutoMovieGeometryCaptureRecord } from "@automovie/geometry";
import type {
  IAutoMovieCaptureObservationError,
  IAutoMovieCaptureRecord,
  IAutoMovieCaptureRecordDrawnCell,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";
import type { ICaptureSelection } from "./ICaptureSelection";
import type { ICaptureSettled } from "./ICaptureSettled";
import { isChosenTime } from "./isChosenTime";

/** Choose the cells of a record that can show a capture check, or tell why none can. */
export function selectCaptureCells(
  { check, record }: AutoMovieCompilerCheckJudging.ICaptureRequest,
): ICaptureSelection | ICaptureSettled {
  function settle(
    state: AutoMovieCompilerCheckJudging.IVerdict["state"],
    message: string,
  ): ICaptureSettled {
    return {
      type: "settled",
      verdict: { state, message, evidence: check.record },
    };
  }
  const observation: IAutoMovieResult<
    IAutoMovieCaptureRecord.IObserved,
    IAutoMovieCaptureObservationError,
    null
  > = AutoMovieGeometryCaptureRecord.observe(record);
  if (!observation.success)
    return settle(
      "unobserved",
      observation.errors.map(describeObservationError).join("\n"),
    );
  const capture: IAutoMovieCaptureRecord.IObserved = observation.value;
  if (capture.subject !== check.subject)
    return settle("unobserved", OTHER_SUBJECT);

  const rows: IAutoMovieCaptureRecord.IObservationCell[] = capture.rows.filter(
    ({ time }: IAutoMovieCaptureRecord.IObservationCell): boolean =>
      isChosenTime(check.at, {
        filmTime: time.seconds,
        ...(time.frame === null ? {} : { outputFrame: time.frame }),
      }),
  );
  if (
    rows.some(
      ({ view, pass }: IAutoMovieCaptureRecord.IObservationCell): boolean =>
        view !== check.view || pass !== check.pass,
    )
  )
    return settle(
      "unobserved",
      `Capture the selected interval through only ${check.view} / ${check.pass}; this audit combines other views or passes.`,
    );
  if (rows.length === 0)
    return settle("unobserved", "The requested samples were not captured.");
  const drawn: IAutoMovieCaptureRecordDrawnCell[] = rows.filter(
    (row): row is IAutoMovieCaptureRecordDrawnCell => row.success,
  );
  if (drawn.length !== rows.length)
    return settle("failed", "A selected capture cell failed to draw.");

  const coverage: readonly IAutoMovieInspectionDiagnostics.ICoverageRange[] =
    capture.coverage.filter(
      (range: IAutoMovieInspectionDiagnostics.ICoverageRange): boolean =>
        range.scope === check.occurrence &&
        range.coverage.check === check.diagnostic.check &&
        range.coverage.key === check.diagnostic.key,
    );
  return {
    type: "cells",
    capture,
    cells: drawn.filter((cell: IAutoMovieCaptureRecordDrawnCell): boolean => {
      const matching: readonly IAutoMovieInspectionDiagnostics.ICoverageRange[] =
        coverage.filter(
          (range: IAutoMovieInspectionDiagnostics.ICoverageRange): boolean =>
            covers(range, cell.time),
        );
      return (
        matching.length !== 0 &&
        matching.every(
          (range: IAutoMovieInspectionDiagnostics.ICoverageRange): boolean =>
            range.coverage.success,
        )
      );
    }),
  };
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

/**
 * Whether a range was sampled at a cell. A range over frames counts only when it sampled each of
 * them, and any other range only at its single second.
 */
function covers(
  { first, last, samples }: IAutoMovieInspectionDiagnostics.ICoverageRange,
  { frame, seconds }: IAutoMovieCaptureRecordDrawnCell["time"],
): boolean {
  return frame !== null &&
    first.outputFrame !== undefined &&
    last.outputFrame !== undefined
    ? first.outputFrame <= frame &&
        frame <= last.outputFrame &&
        samples === last.outputFrame - first.outputFrame + 1
    : first.filmTime === seconds && last.filmTime === seconds;
}

const OTHER_SUBJECT: string =
  "Capture the selected subject with its diagnostic enabled.";
