/**
 * Index the finite station plan of one loft preparation.
 *
 * Each capability reads a declared section once. Outside the grid, keep
 * the section being traversed, independently for each supplied span end.
 * Publish a replacement only after the new section has been admitted.
 */
export function prepareStationReaders(
  stations: readonly number[],
  spanEnd?: (station: number) => number,
): <T>(
  build: (station: number) => T,
  admitted: (entry: T) => boolean,
  seed?: readonly [number, T],
) => (station: number) => T {
  function key(station: number): number | "-0" {
    return Object.is(station, -0) ? "-0" : station;
  }
  const grid: Set<number | "-0"> = new Set();
  for (const station of stations) grid.add(key(station));
  return function bind<T>(
    build: (station: number) => T,
    admitted: (entry: T) => boolean,
    seed?: readonly [number, T],
  ): (station: number) => T {
    const rows: Map<number | "-0", T> = new Map();
    const active: (number | "-0" | undefined)[] = [];
    if (seed !== undefined) rows.set(key(seed[0]), seed[1]);
    return (station: number): T => {
      const id: number | "-0" = key(station);
      const row: T | undefined = rows.get(id);
      if (row !== undefined) return row;
      const entry: T = build(station);
      if (!admitted(entry)) return entry;
      if (!grid.has(id)) {
        const slot: number = spanEnd?.(station) ?? 0;
        const previous: number | "-0" | undefined = active[slot];
        if (previous !== undefined) rows.delete(previous);
        active[slot] = id;
      }
      rows.set(id, entry);
      return entry;
    };
  };
}
