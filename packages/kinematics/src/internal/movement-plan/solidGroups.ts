import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { solidLifetimes } from "./solidLifetimes";

/** Only a staging with a clearance requirement couples otherwise prescribed paths. */
export function solidGroups(
  staging: IAutoMovieResolvedStaging,
  seconds?: Float64Array,
): readonly (readonly number[])[] {
  return staging.staging.clearance === null ? [] : solidLifetimes(staging, seconds);
}
