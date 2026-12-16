import type { IAutoMovieHumanDigitSpan } from "@automovie/interface";

/** Check all three spans before interpolating or normalizing at the web. */
export function validateHumanDigitSpanKnots(
  knots: IAutoMovieHumanDigitSpan.Knots,
): void {
  for (const knot of knots)
    if (
      !Number.isFinite(knot.width) || knot.width <= 0 ||
      !Number.isFinite(knot.palmar) || knot.palmar <= 0 ||
      !Number.isFinite(knot.dorsal) || knot.dorsal <= 0
    )
      throw new Error("Digit taper measurements must be finite and positive");
}
