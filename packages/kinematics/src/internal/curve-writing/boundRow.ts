import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { SHORTER } from "../least-work/SHORTER";
import type { RateBound } from "../mass-movement/RateBound";

/** Give the bounds of a frame as `fitMotion` asks for them, its place and its attitude each by itself. */
export function boundRow(
  rates: (part: IAutoMovieMotionInterval) => RateBound,
): (kind: "place" | "attitude", start: number, end: number) => Float64Array | null {
  return (kind, start, end) => {
    const one: RateBound = rates({ start, end });
    if (one === null) return null;
    if (one === "shorter") return SHORTER;
    return kind === "place" ? one.place : one.turn;
  };
}
