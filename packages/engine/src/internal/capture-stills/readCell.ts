import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";
import { hasCellAddress } from "./hasCellAddress";
import type { IStoredStill } from "./IStoredStill";
import { readStill } from "./readStill";
import type { IAutoMovieCaptureRecord } from "@automovie/interface";

/**
 * Admit the minimum draw outcome and address common to both readers.
 */
export function readCell(
  value: unknown,
): IAutoMovieCaptureRecord.IObservationCell | null {
  const row: IFields | null = fieldsOf(value);
  if (row === null || !hasCellAddress(row)) return null;
  const { view, pass, time }: IAutoMovieCaptureRecord.IObservedCellAddress =
    row;
  if (row.success === false)
    return row.motionTrails === undefined
      ? { success: false, view, pass, time }
      : null;
  const still: (IFields & IStoredStill) | null = readStill(row);
  if (still === null) return null;
  return {
    success: true,
    view,
    pass,
    time,
    file: still.file,
    ...(still.hash === undefined ? {} : { hash: still.hash }),
    ...(still.fileSha256 === undefined ? {} : { fileSha256: still.fileSha256 }),
    ...(still.motionTrails === undefined
      ? {}
      : { motionTrails: still.motionTrails }),
  };
}
