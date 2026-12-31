import type { IAutoMovieInspectionPick } from "@automovie/interface";

import { isCapturePick } from "./isCapturePick";

/**
 * Read the picks a drawn row records: what lies under each point the capture
 * request asked, in the request's order.
 *
 * @param value A drawn row's parsed `picks` member.
 * @returns The picks, or null when the value is not an array of picks, each
 *   with its point within the picture, its hits nearest first and the paths it
 *   skipped. A hit whose surface point names no triangle place is refused.
 */
export function readCapturePicks(
  value: unknown,
): IAutoMovieInspectionPick[] | null {
  return Array.isArray(value) && value.every(isCapturePick) ? value : null;
}
