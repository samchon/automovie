import type { IAutoMovieCaptureTime } from "@automovie/interface";

import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import { isCount } from "../capture-journal/isCount";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";

/**
 * Check time on a subject clock, with an optional known grid index.
 */
export function isCellTime(value: unknown): value is IAutoMovieCaptureTime {
  const fields: IFields | null = fieldsOf(value);
  return (
    fields !== null &&
    typeof fields.seconds === "number" &&
    (fields.frame === null || isCount(fields.frame))
  );
}
