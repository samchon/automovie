import type { IAutoMovieMotionError } from "@automovie/interface";

import { same } from "../continuation/same";

/** Match each repeated opening finding once. Keep every distinct finding in order. */
export function newTravelFindings(
  current: readonly IAutoMovieMotionError[],
  measured?: readonly IAutoMovieMotionError[],
): readonly IAutoMovieMotionError[] {
  if (!current.length || !measured?.length) return current;
  const pending: IAutoMovieMotionError[] = [...measured];
  return current.filter((finding: IAutoMovieMotionError): boolean => {
    const index: number = pending.findIndex(
      (prior: IAutoMovieMotionError): boolean => same(prior, finding),
    );
    if (index < 0) return true;
    pending.splice(index, 1);
    return false;
  });
}
