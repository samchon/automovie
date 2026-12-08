import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { readInterval } from "../capture-clock/readInterval";
import { readTime } from "../capture-clock/readTime";
import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import { isStrings } from "../capture-journal/isStrings";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";
import { isMeasurement } from "./isMeasurement";
import { isPoint } from "./isPoint";

/**
 * Read the finding payload carried by a round comparison.
 */
export function readObservation(
  value: unknown,
): IAutoMovieInspectionDiagnostics.IObservation | null {
  const fields: IFields | null = fieldsOf(value);
  const finding: IFields | null = fieldsOf(fields?.finding);
  const witness: IFields | null = fieldsOf(finding?.witness);
  if (
    fields === null ||
    finding === null ||
    witness === null ||
    typeof finding.check !== "string" ||
    typeof finding.key !== "string" ||
    typeof finding.code !== "string" ||
    !isStrings(finding.paths) ||
    (finding.category !== "error" && finding.category !== "warning") ||
    (finding.confidence !== "candidate" &&
      finding.confidence !== "confirmed") ||
    typeof finding.message !== "string" ||
    (witness.rank !== undefined && typeof witness.rank !== "number") ||
    (witness.point !== undefined && !isPoint(witness.point)) ||
    (witness.measurements !== undefined &&
      (!Array.isArray(witness.measurements) ||
        !witness.measurements.every(isMeasurement)))
  )
    return null;
  const time: IAutoMovieInspectionDiagnostics.ITime | null =
    readTime(fields.time);
  const witnessTime: IAutoMovieInspectionDiagnostics.ITime | null | undefined =
    witness.time === undefined ? undefined : readTime(witness.time);
  const interval: IAutoMovieInspectionDiagnostics.IInterval | null | undefined =
    witness.interval === undefined ? undefined : readInterval(witness.interval);
  if (time === null || witnessTime === null || interval === null) return null;

  const observation: IAutoMovieInspectionDiagnostics.IObservation =
    value as IAutoMovieInspectionDiagnostics.IObservation;
  if (witnessTime === witness.time && interval === witness.interval)
    return time === fields.time ? observation : { ...observation, time };
  return {
    ...observation,
    time,
    finding: {
      ...observation.finding,
      witness: {
        ...observation.finding.witness,
        ...(witnessTime === undefined ? {} : { time: witnessTime }),
        ...(interval === undefined ? {} : { interval }),
      },
    },
  };
}
