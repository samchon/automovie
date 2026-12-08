import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * Preserve a physically impossible equipment-solid request as an ordinary
 * refusal.
 *
 * @param archetype Producer identity for an actionable physical refusal.
 * @param axis Equipment part or derived support identity.
 * @param value Original geometry and obstacle facts, without an invented
 *   feasible interval.
 * @param obstacle Interfering body-sphere identity.
 * @throws {AutoMovieArchetypeRefusal} Always, retaining only ordinary request
 *   facts and an actionable authored-fit correction.
 */
export function refuseQuadrupedEquipmentSolid(
  archetype: string,
  axis: string,
  value: unknown,
  obstacle: string,
): never {
  throw new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype,
    axis: `equipment.${axis}`,
    value,
    feasible: null,
    reason: `the real equipment must remain outside ${obstacle} with its authored clearance`,
    fix: "change the authored equipment dimensions or choose an explicitly compatible body reference",
  });
}
