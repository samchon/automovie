import type { IHumanDigitRootSpec } from "./IHumanDigitRootSpec";

/** Validate the active blend and its optional contact constraints. */
export function validateHumanDigitRegistration(
  spec: Omit<IHumanDigitRootSpec, "root">,
  knotCount?: number,
): void {
  if (spec.digit.length === 0)
    throw new Error("digit root spec requires a non-empty digit name");
  if (spec.chords.length === 0)
    throw new Error(
      "digit root " + spec.digit + " requires at least one blend chord",
    );
  for (const chord of spec.chords)
    if (!Number.isFinite(chord) || chord <= 0)
      throw new Error(
        "digit root " + spec.digit + " requires strictly positive blend chords",
      );
  if (spec.places === undefined) return;
  for (const place of spec.places) {
    if (!Number.isInteger(place.side) || place.side < 0 || place.side > 3)
      throw new Error("digit root requires a cardinal wall side");
    if (!Number.isFinite(place.proud))
      throw new Error("digit root requires finite wall registration");
    if (!Number.isSafeInteger(place.knot) || place.knot < 0)
      throw new Error(
        "digit root " + spec.digit + " requires non-negative integer place knot indices",
      );
    if (knotCount !== undefined && place.knot >= knotCount)
      throw new Error("digit registration beyond the last knot of " + spec.digit);
  }
}
