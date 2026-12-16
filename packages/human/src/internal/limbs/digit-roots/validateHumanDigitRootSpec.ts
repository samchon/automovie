import type { IHumanDigitRootSpec } from "./IHumanDigitRootSpec";
import { validateHumanDigitRegistration } from "./validateHumanDigitRegistration";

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
  validateHumanDigitRegistration(spec);
  if (!Number.isFinite(spec.root.station))
    throw new Error("digit root requires a finite station");
  if (!Number.isFinite(spec.root.bury) || spec.root.bury <= 0)
    throw new Error(
      "digit root " + spec.digit + " requires a positive bury length",
    );
  const pole: number = spec.root.station - spec.root.bury;
  if (!Number.isFinite(pole) || pole >= spec.root.station)
    throw new Error("digit root requires a representable buried pole");
  for (const reach of spec.root.reach) {
    if (!Number.isFinite(reach) || reach <= 0)
      throw new Error(
        "digit root " + spec.digit + " requires strictly positive reach shares",
      );
  }
}
