import { createArchetypeError } from "../seeded-parameters/createArchetypeError";

/**
 * Refuse a malformed lunge.
 * @param archetype The equid's archetype id.
 * @param axis The refused parameter's path.
 * @param value The refused value.
 * @param reason Why it is refused.
 * @throws {IAutoMovieArchetypeError} Always.
 */
export function refuseEquineLunge(
  archetype: string,
  axis: string,
  value: unknown,
  reason: string,
): never {
  throw createArchetypeError({
    kind: "parameter",
    archetype,
    axis,
    value,
    feasible: null,
    reason,
    fix: "Give a positive radius, acceleration and turn, reins that alternate sides, and works of positive laps within their gaits' speeds.",
  });
}
