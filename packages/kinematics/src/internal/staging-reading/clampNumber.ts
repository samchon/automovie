import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

/**
 * Take the nearest admitted number in place of a stated one outside its range. `null` when no
 * number stands there, or when the range has no nearest one because its bound is excluded.
 */
export function clampNumber(
  text: object,
  { kind, segments, feasible }: AutoMovieGeometryRigReadingOperations.IReadingFinding,
): AutoMovieGeometryRigReadingOperations.IReadingRemedy | null {
  if (kind !== "range" || feasible?.kind !== "range") return null;
  const stated: unknown = segments.reduce((value: unknown, segment): unknown =>
    (typeof value === "object" && value !== null ? (value as Readonly<Record<string, unknown>>)[segment] : undefined), text);
  if (typeof stated !== "number") return null;
  const { minimum, maximum, open, whole = false } = feasible;
  const near: number = whole ? Math.round(stated) : stated;
  if (
    minimum !== null &&
    near <= minimum &&
    (near < minimum ||
    open === "minimum" ||
    open === "both")
  )
    return open === "minimum" || open === "both" ? null : { at: segments, to: minimum };
  if (
    maximum !== null &&
    near >= maximum &&
    (near > maximum ||
    open === "maximum" ||
    open === "both")
  )
    return open === "maximum" || open === "both" ? null : { at: segments, to: maximum };
  return near === stated ? null : { at: segments, to: near };
}
