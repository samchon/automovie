/**
 * Prepare the refusal of a frame that names one subject twice.
 */
export function prepareSoftWearableRecords<Record>(
  names: readonly string[],
  label: string,
  identity: (entry: Record) => string,
): (entries: readonly Record[], step: number) => (Record | undefined)[] {
  const places = new Map(names.map((name, index) => [name, index] as const));
  return (entries, step) => {
    const slots = new Array<Record | undefined>(names.length);
    const seen = new Set<string>();
    for (const entry of entries) {
      const id = identity(entry);
      if (seen.has(id))
        throw new Error(
          `wearable soft frame[${step}] ${label} ids must be unique`,
        );
      seen.add(id);
      const place = places.get(id);
      if (place !== undefined) slots[place] = entry;
    }
    return slots;
  };
}
