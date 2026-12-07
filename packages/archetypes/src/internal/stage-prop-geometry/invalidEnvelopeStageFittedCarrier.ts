import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * Describe a duplicate or incompatible padded display.
 */
export function invalidEnvelopeStageFittedCarrier(
  displayId: string | undefined,
): AutoMovieArchetypeRefusal {
  return new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype: "stageFittedCarrier",
    axis: "display",
    value: displayId,
    feasible: null,
    reason:
      "a carrier needs a separate display with an admitted padded shaft, cap and crossguard envelope",
    fix: "supply a createStageTwoHandedSwordProp output and a distinct carrier id",
  });
}
