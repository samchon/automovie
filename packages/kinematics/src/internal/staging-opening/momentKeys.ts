import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { prepareMomentKey } from "./prepareMomentKey";

/** Name every moment of a staging so that another reading of it has the same name for it. */
export function momentKeys(
  staging: Pick<IAutoMovieResolvedStaging, "moments" | "durations">,
): readonly string[] {
  const keyOf: ReturnType<typeof prepareMomentKey> = prepareMomentKey(staging);
  return staging.moments.map((_, moment) => keyOf(moment));
}
