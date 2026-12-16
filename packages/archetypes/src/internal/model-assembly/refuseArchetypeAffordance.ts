import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";

/** Report the available contact ids without requiring their frames. */
export function refuseArchetypeAffordance(
  archetype: string,
  name: string,
  id: string,
  alternatives: string[],
): ReturnType<typeof refuseArchetypeOperation> {
  return refuseArchetypeOperation({
    kind: "affordance",
    archetype,
    axis: "affordance",
    value: id,
    feasible: { kind: "alternatives", values: alternatives },
    reason: `${name} has no affordance "${id}"`,
    fix: "name one of the affordances this archetype declares",
  });
}
