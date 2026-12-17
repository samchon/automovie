import { AutoMovieCoreCanonicalJsonError } from "../../text/AutoMovieCoreCanonicalJsonError";

/*
 * Refuse cycles while permitting repeated, non-recursive references.
 */
export function enterCanonicalContainer(
  active: Set<object>,
  value: object,
): void {
  if (active.has(value))
    throw new AutoMovieCoreCanonicalJsonError(
      "cyclic-value",
      "a container refers to itself through its active ancestry",
    );
  active.add(value);
}
