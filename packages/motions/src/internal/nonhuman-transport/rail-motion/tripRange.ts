import type { IAutoMovieEngineRefusal } from "@automovie/engine";

import type { AutoMovieMotionRail } from "../../../entity/AutoMovieMotionRail";

/** Admit both limits of the monotone trip on open track. */
export function tripRange(
  { path, run }: AutoMovieMotionRail.ITrip,
  minimum: number,
): IAutoMovieEngineRefusal<"head"> | null {
  if (path.closed) return null;
  const maximum: number = path.length;
  for (const endpoint of ["from", "to"] as const) {
    const value: number = run[endpoint];
    if (value < minimum || value > maximum)
      return {
        success: false,
        type: "head",
        axis: `run.${endpoint}`,
        value,
        feasible: { type: "range", minimum, maximum, unit: "m" },
        fix: "Set the head's arc distance within the occupied track range.",
      };
  }
  return null;
}
