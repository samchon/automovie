import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";

/**
 * Find the performers whose bodies may depend on those of others.
 *
 * Two performers are joined when an action of one names the other, or when both
 * name the same prop, over any number of steps. This takes more performers than
 * those that really read each other, and never fewer. A cloth joins nobody,
 * because no body follows it here.
 *
 * @returns The given performers with everyone joined to one of them.
 */
export function joinedPerformers(
  { timing, props }: Pick<IPerformanceSnapshot, "timing" | "props">,
  performers: Iterable<string>,
): ReadonlySet<string> {
  const rigid = props.filter((prop) => !prop.soft);
  const known: ReadonlySet<string> = new Set([...timing.performers, ...rigid.map(({ id }) => id)]);
  const groups: ReadonlySet<string>[] = [];
  for (const { row, parts } of timing.humans ?? []) groups.push(collect(parts, known, new Set([row.performer])));
  for (const prop of rigid) groups.push(collect(prop, known, new Set()));
  const joined = new Set(performers);
  for (let count = -1; count !== joined.size;) {
    count = joined.size;
    for (const group of groups) if ([...group].some((id) => joined.has(id))) for (const id of group) joined.add(id);
  }
  return joined;
}

/** Add every known name that stands anywhere in plain data. */
function collect(value: unknown, known: ReadonlySet<string>, into: Set<string>): Set<string> {
  if (typeof value === "string") {
    if (known.has(value)) into.add(value);
  } else if (typeof value === "object" && value !== null) {
    for (const [key, item] of Object.entries(value)) {
      if (known.has(key)) into.add(key);
      collect(item, known, into);
    }
  }
  return into;
}
