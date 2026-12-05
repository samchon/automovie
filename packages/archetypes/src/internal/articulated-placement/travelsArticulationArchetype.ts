/** Copies supplied absolute travel entries into a new map for admission. */
export function travelsArticulationArchetype<Id extends string>(
  state: Partial<Record<Id, number>>,
): Map<string, number> {
  const inputs: Map<string, number> = new Map();
  for (const [id, value] of Object.entries<number | undefined>(state))
    if (value !== undefined) inputs.set(id, value);
  return inputs;
}
