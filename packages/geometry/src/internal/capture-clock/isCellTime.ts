import type { IAutoMovieCaptureTime } from "@automovie/interface";

import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { isCount } from "../capture-journal/isCount";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";

/**
 * Check time on a subject clock, with an optional known grid index.
 */
export function isCellTime(value: unknown): value is IAutoMovieCaptureTime {
  const fields: ICaptureRecordFields | null = readCaptureRecordFields(value);
  return (
    fields !== null &&
    typeof fields.seconds === "number" &&
    (fields.frame === null || isCount(fields.frame))
  );
}
