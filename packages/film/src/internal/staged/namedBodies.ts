/** Collect the ids of the bodies that frames name, however deep the terms lie in one another. */
export function namedBodies(
  terms: unknown,
  found: Set<string> = new Set(),
): Set<string> {
  if (typeof terms !== "object" || terms === null) return found;
  for (const [field, value] of Object.entries(terms))
    if (field === "body" && typeof value === "string") found.add(value);
    else namedBodies(value, found);
  return found;
}
