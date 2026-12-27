import type { IGearTie } from "./IGearTie";

/**
 * Index ties in declaration order. Each reachable row is expanded once,
 * even if every coordinate in the row has already been reached.
 */
export function prepareTied(
  ties: readonly Pick<IGearTie, "coordinates">[],
  bears: (coordinate: number) => boolean,
): (from: readonly number[]) => readonly number[] {
  const incident = new Map<number, number[]>();
  for (const [index, { coordinates }] of ties.entries())
    for (const coordinate of coordinates) {
      const list = incident.get(coordinate);
      if (list) list.push(index);
      else incident.set(coordinate, [index]);
    }
  return (from) => {
    const reached = new Set(from);
    const expanded = new Set<number>();
    for (const coordinate of reached)
      for (const row of incident.get(coordinate) ?? []) {
        if (expanded.has(row)) continue;
        expanded.add(row);
        for (const other of ties[row]!.coordinates)
          if (!reached.has(other) && !bears(other)) reached.add(other);
      }
    return [...reached];
  };
}
