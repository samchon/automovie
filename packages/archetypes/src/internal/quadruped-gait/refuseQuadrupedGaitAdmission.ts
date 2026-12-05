import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * One structured admission refusal, in the table admission's terms.
 */
export function refuseQuadrupedGaitAdmission(axis: string, value: unknown, reason: string): never {
  throw new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype: "quadrupedLocomotion",
    axis,
    value,
    reason,
    fix: "Supply an explicit valid locomotion table or authored clock.",
  });
}
