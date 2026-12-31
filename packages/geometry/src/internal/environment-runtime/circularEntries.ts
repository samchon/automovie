import type { IEnvironmentInput } from "./IEnvironmentInput";

/** The entries that wait, directly or through others, for entries that wait for each other. */
export function circularEntries({ source }: Pick<IEnvironmentInput, "source">): ReadonlySet<string> {
  const waits = new Map<string, readonly string[]>();
  for (const entry of source.entries) {
    if (waits.has(entry.id)) continue;
    // A missing end waits for nothing. The entry that lacks it tells of it at its own field.
    waits.set(entry.id, entry.type === "connect"
      ? [entry.content.from, entry.content.to, ...(entry.content.over ?? []).map((stop) => stop?.at)]
        .flatMap((path) => path?.[0] ?? [])
      : entry.place?.on ? [entry.place.on[0]] : []);
  }
  const open = new Set<string>();
  const closed = new Set<string>();
  const found = new Set<string>();
  const circles = (id: string): boolean => {
    if (closed.has(id)) return found.has(id);
    if (open.has(id)) return true;
    open.add(id);
    for (const next of waits.get(id) ?? []) if (circles(next)) found.add(id);
    open.delete(id);
    closed.add(id);
    return found.has(id);
  };
  for (const id of waits.keys()) circles(id);
  return found;
}
