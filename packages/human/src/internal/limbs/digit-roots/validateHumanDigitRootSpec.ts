import type { IHumanDigitRootSpec } from "./IHumanDigitRootSpec";

/**
 * Validate the geometric admissibility of a digit root-attachment specification.
 *
 * Domain invariants (`Derived`):
 * - All four cardinal root reach shares must be strictly positive (`> 0`).
 * - Buried closure length `root.bury` must be strictly positive (`> 0`).
 * - Blend chord table must be non-empty with every chord strictly positive (`> 0`).
 * - Every optional `places` entry must reference a non-negative integer knot index.
 */
export function validateHumanDigitRootSpec(spec: IHumanDigitRootSpec): void {
  if (spec.digit.length === 0)
    throw new Error("digit root spec requires a non-empty digit name");
  if (spec.root.bury <= 0)
    throw new Error(
      "digit root " + spec.digit + " requires a positive bury length",
    );
  for (const reach of spec.root.reach) {
    if (reach <= 0)
      throw new Error(
        "digit root " + spec.digit + " requires strictly positive reach shares",
      );
  }
  if (spec.chords.length === 0)
    throw new Error(
      "digit root " + spec.digit + " requires at least one blend chord",
    );
  for (const chord of spec.chords) {
    if (chord <= 0)
      throw new Error(
        "digit root " + spec.digit + " requires strictly positive blend chords",
      );
  }
  if (spec.places !== undefined) {
    for (const place of spec.places) {
      if (!Number.isInteger(place.knot) || place.knot < 0)
        throw new Error(
          "digit root " +
            spec.digit +
            " requires non-negative integer place knot indices",
        );
    }
  }
}
