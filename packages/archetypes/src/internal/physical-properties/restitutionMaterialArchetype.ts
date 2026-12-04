import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

import type { AutoMovieArchetypeMaterial } from "../../core/AutoMovieArchetypeMaterial";

/** Accepts a finite normal restitution ratio or returns null for omission. */
export function restitutionMaterialArchetype(
  material: AutoMovieArchetypeMaterial.Kind,
  explicit: number | undefined,
  archetype: string,
): number | null {
  if (explicit === undefined) return null;
  if (explicit >= 0 && explicit <= 1) return explicit;
  throw new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype,
    axis: "restitution",
    value: explicit,
    feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
    reason: `normal restitution for ${material} must be a ratio from zero through one`,
    fix: "give a measured or explicitly authored normal restitution in that interval",
  });
}
