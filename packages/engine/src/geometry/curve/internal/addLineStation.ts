/*
 * Add a value to a line's set, creating the set on its first value.
 */
export function addLineStation(
  lines: Map<number, Set<number>>,
  line: number,
  value: number,
): void {
  const stations: Set<number> | undefined = lines.get(line);
  if (stations === undefined) lines.set(line, new Set([value]));
  else stations.add(value);
}
