import type { IAutoMovieCaptureRecord } from "@automovie/interface";

import { isCellTime } from "../capture-clock/isCellTime";
import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";

/**
 * Check the address shared by recorded stills and failed cells.
 */
export function hasCellAddress(
  row: ICaptureRecordFields,
): row is ICaptureRecordFields & IAutoMovieCaptureRecord.IObservedCellAddress {
  return (
    typeof row.view === "string" &&
    typeof row.pass === "string" &&
    isCellTime(row.time)
  );
}
