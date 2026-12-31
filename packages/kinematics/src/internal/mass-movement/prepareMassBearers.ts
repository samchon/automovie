import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMassCourse } from "./IMassCourse";

/**
 * Orient each active hold toward the nearest support. A pair of groups can
 * change roles at a phase boundary. Several holds between the same groups
 * share one transfer of weight. No load travels twice down a shared path.
 */
export function prepareMassBearers(
  courses: readonly (IMassCourse | null)[],
  members: readonly number[] = courses.map((_, group) => group),
) {
  // Retain the caller's group numbers while visiting only this component.
  function collect<T>(read: (group: number) => T): T[] {
    const out: T[] = [];
    for (const group of members) out[group] = read(group);
    return out;
  }
  const cuts = [...new Set(members.flatMap((group) =>
    courses[group]?.stretches.flatMap(({ begin, end }) => [begin, end]) ?? []))].sort((
      a,
      b,
    ) => a - b);

  function build(second: number) {
    const active = collect((group) => {
      const course = courses[group];
      if (!course) return null;
      const { stretches } = course;
      let low = 0;
      let high = stretches.length;
      while (low < high) {
        const middle = (low + high) >>> 1;
        if (stretches[middle]!.end <= second) low = middle + 1;
        else high = middle;
      }
      const one = stretches[low];
      return one && one.begin <= second ? one : null;
    });
    const order: number[] = [];
    const depth = collect((group): number => {
      const one = active[group];
      if (!one?.source.contacts.length) return Infinity;
      order.push(group);
      return 0;
    });
    for (const group of order)
      for (const other of active[group]!.holders)
        if (active[other] && depth[other] === Infinity) {
          depth[other] = depth[group]! + 1;
          order.push(other);
        }
    const burdens = collect((): number[] => []);
    const bearers = collect((group) => {
      const one = active[group];
      const found = [...new Set(one?.holders)].filter(
        (other) => depth[other]! < depth[group]!,
      );
      for (const other of found) burdens[other]!.push(group);
      return found;
    });
    const mass = collect((group) => active[group]?.source.mass ?? 0);
    for (let i = order.length - 1; i >= 0; --i) {
      const group = order[i]!;
      for (const other of burdens[group]!)
        mass[group] = mass[group]! + mass[other]! / bearers[other]!.length;
    }
    return { bearers, burdens, mass, depth };
  }

  const known = new Map<number, ReturnType<typeof build>>();
  return (second: number, side: AutoMovieCompilerSide = "right") => {
    let low = 0;
    let high = cuts.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (
        cuts[middle]! < second ||
        (side === "right" &&
        cuts[middle] === second)
      )
        low = middle + 1;
      else high = middle;
    }
    const interval = Math.min(cuts.length - 2, Math.max(0, low - 1));
    let result = known.get(interval);
    if (!result) {
      result = build(cuts[interval] ?? second);
      known.set(interval, result);
    }
    return result;
  };
}
