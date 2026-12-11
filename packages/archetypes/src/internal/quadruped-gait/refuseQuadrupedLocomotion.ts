import { createArchetypeError } from "../seeded-parameters/createArchetypeError";

/**
   * One structured admission refusal with no hidden fallback.
   */
export function refuseQuadrupedLocomotion(axis: string, value: unknown, reason: string): never {
  throw createArchetypeError({
    kind: "parameter",
    archetype: "quadrupedLocomotion",
    axis,
    value,
    reason,
    fix: "Supply an explicit valid locomotion table or authored clock.",
  });
}
