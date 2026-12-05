/** A repeated ID is ambiguous even when both entries are the same object. */
export function prepareUniqueRoundLookup<Value extends { readonly id: string }>(
  values: readonly Value[],
  shared: boolean,
): (id: string | undefined) => Value | undefined {
  if (!shared)
    return (id: string | undefined): Value | undefined => {
    const matches: Value[] = values.filter((value) => value.id === id);
    return matches.length === 1 ? matches[0] : undefined;
  };
  const byId: Map<string, Value | null> = new Map();
  values.forEach((value: Value): void => {
    const id: string = value.id;
    byId.set(id, byId.has(id) ? null : value);
  });
  return (id: string | undefined): Value | undefined =>
    id === undefined ? undefined : (byId.get(id) ?? undefined);
}
