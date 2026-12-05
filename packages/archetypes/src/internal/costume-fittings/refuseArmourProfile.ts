import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";

/**
 * Geometrically impossible data remains an actionable producer refusal.
 */
export function refuseArmourProfile(kind: AutoMovieArchetypeArmour.Kind, reason: string): never {
  throw new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype: "armour",
    axis: "measure",
    value: kind,
    feasible: null,
    reason,
    fix: "supply fitting dimensions compatible with the selected record and its real wall geometry",
  });
}
