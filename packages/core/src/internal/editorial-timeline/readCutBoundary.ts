import type { IAutoMovieViolationCollector } from "@automovie/interface";

import type { CutBoundary } from "./CutBoundary";

/** Refuse absent or unreadable values at the addressed boundary. */
export function readCutBoundary(
  boundary: CutBoundary,
  key: string,
  side: string,
  path: string,
  out: IAutoMovieViolationCollector,
): number[] | undefined {
  if (!boundary.success) {
    out.push(
      "type",
      path,
      `${side} object motion could not be sampled: ${boundary.fault}`,
      key,
    );
    return undefined;
  }
  const place: number = boundary.places.get(key) ?? -1;
  const value: number[] | undefined = boundary.channels[place]?.value;
  if (boundary.discontinuities?.[place] === true)
    out.push(
      "type",
      path,
      `${side} requires a left limit at a track start, STEP key or loop wrap`,
      key,
    );
  else if (value === undefined)
    out.push(
      "type",
      path,
      `${side} lacks an active object-motion track for the requested prop channel`,
      key,
    );
  else return value;
  return undefined;
}
