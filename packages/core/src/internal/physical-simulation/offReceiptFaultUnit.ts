import type { IAutoMovieVector3 } from "@automovie/interface";

import { RECEIPT_FAULT_NORMAL_TOLERANCE } from "./RECEIPT_FAULT_NORMAL_TOLERANCE";

/** Whether a normal's length leaves the unit tolerance. */
export function offReceiptFaultUnit(normal: IAutoMovieVector3): boolean {
  return Math.abs(Math.hypot(normal.x, normal.y, normal.z) - 1) >
    RECEIPT_FAULT_NORMAL_TOLERANCE;
}
