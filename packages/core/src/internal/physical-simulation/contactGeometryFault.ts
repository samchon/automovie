import type { IAutoMovieVector3 } from "@automovie/interface";

import { offReceiptFaultUnit } from "./offReceiptFaultUnit";

/**
 * Whether contact geometry breaks its domain: a unit normal, a closed or
 * penetrating signed separation and a nonnegative material compression.
 */
export function contactGeometryFault(
  normal: IAutoMovieVector3,
  separation: number,
  compression: number,
): boolean {
  return offReceiptFaultUnit(normal) || separation > 0 || compression < 0;
}
