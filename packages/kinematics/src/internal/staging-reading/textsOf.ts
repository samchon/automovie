/** Collect all declared text in a fresh set. Numbers in typed arrays hold none. */
export function textsOf(declared: unknown): Set<string> {
  const found: Set<string> = new Set();
  if (typeof declared === "string") return found.add(declared);
  if (typeof declared !== "object" || declared === null) return found;
  const open: (string | object)[] = [declared];
  while (open.length > 0) {
    const value: string | object = open.pop()!;
    if (typeof value === "string") found.add(value);
    else if (!ArrayBuffer.isView(value))
      // Keep reverse visit order, but never stack numeric coordinates or other non-text scalars.
      for (const inner of Object.values(value))
        if (typeof inner === "string" || (typeof inner === "object" && inner !== null))
          open.push(inner);
  }
  return found;
}
