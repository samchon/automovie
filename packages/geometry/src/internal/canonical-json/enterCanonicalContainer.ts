import { AutoMovieGeometryCanonicalJsonError } from "../../text/AutoMovieGeometryCanonicalJsonError";

/*
 * Refuse cycles while permitting repeated, non-recursive references.
 */
export function enterCanonicalContainer(
  active: Set<object>,
  value: object,
): void {
  if (active.has(value))
    throw new AutoMovieGeometryCanonicalJsonError(
      "cyclic-value",
      "a container refers to itself through its active ancestry",
    );
  active.add(value);
}
