import type { IAutoMovieInstantReference } from "@automovie/interface";

/** Whether a value names a moment. */
export function isMoment(value: unknown): value is IAutoMovieInstantReference {
  if (typeof value !== "object" || value === null || "type" in value === false)
    return false;
  return value.type === "instant" ||
    value.type === "edge" ||
    (value.type === "between" &&
    "share" in value);
}
