import { isCellTime } from "../capture-clock/isCellTime";
import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import type { IAutoMovieCaptureRecord } from "@automovie/interface";

/**
 * Check the address shared by recorded stills and failed cells.
 */
export function hasCellAddress(
  row: IFields,
): row is IFields & IAutoMovieCaptureRecord.IObservedCellAddress {
  return (
    typeof row.view === "string" &&
    typeof row.pass === "string" &&
    isCellTime(row.time)
  );
}
