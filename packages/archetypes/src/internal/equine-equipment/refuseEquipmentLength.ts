import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/** Report a fitting dimension whose lower bound is excluded. */
export function refuseEquipmentLength(
  archetype: "halter" | "hobble",
  axis: string,
  value: number | undefined,
  minimum: number,
): AutoMovieArchetypeRefusal {
  return new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype,
    axis,
    value: value ?? null,
    feasible: { kind: "range", minimum, maximum: null, unit: "m", open: "minimum" },
    reason: `The ${axis} must be finite and greater than ${minimum} m.`,
    fix: `Set ${axis} to a length greater than ${minimum} m.`,
  });
}
