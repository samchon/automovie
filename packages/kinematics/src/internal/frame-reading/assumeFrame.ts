import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IFramePlace } from "./IFramePlace";
import { refuseFrame } from "./refuseFrame";

/** Give a frame the attitude that is assumed where its rule names no single one, and tell which one it is. */
export function assumeFrame(
  value: IFramePlace,
  told: number,
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieStagingResult<IFramePlace> {
  const { errors } = refuseFrame("missing", told, expected, reason, fix);
  return {
    success: true,
    value,
    warnings: errors.map((error) => ({ ...error, severity: "warning" })),
  };
}
