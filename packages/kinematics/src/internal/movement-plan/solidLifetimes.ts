import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/**
 * Components of the closed lifetimes in which solids can meet. They can
 * touch on either side of a cut, including cuts grouped by clock tolerance.
 * Unknown lifetimes or loose matter keep the joint clearance problem.
 */
export function solidLifetimes(
  { bodies, staging }: IAutoMovieResolvedStaging,
  seconds?: Float64Array,
): readonly (readonly number[])[] {
  const solids = bodies.flatMap(({ rig }, body) =>
    rig.rig.links.some(({ solids }) => solids.length) ? [body] : [],
  );
  if (solids.length === 0) return [];
  if (!seconds || solids.length === 1 || bodies.some(({ rig }) => rig.rig.loose?.length))
    return [solids];
  const lives: { body: number; start: number; end: number }[] = [];
  let latest = -Infinity;
  let earliest = Infinity;
  for (const body of solids) {
    const { from, to } = bodies[body]!;
    const start = seconds[from];
    const end = seconds[to];
    // An unresolved clock cannot prove separation.
    if (start === undefined || end === undefined || start === -Infinity || end === Infinity || start > end)
      return [solids];
    lives.push({ body, start, end });
    latest = Math.max(latest, start);
    earliest = Math.min(earliest, end);
  }
  const tolerance = staging.tolerance.time;
  if (latest - earliest <= tolerance) return [solids];
  lives.sort((a, b) => a.start - b.start || a.body - b.body);
  const groups: number[][] = [];
  const owner = new Map<number, number[]>();
  let until = -Infinity;
  for (const { body, start, end } of lives) {
    if (start - until > tolerance) groups.push([]);
    owner.set(body, groups[groups.length - 1]!);
    until = Math.max(until, end);
  }
  // The sweep decides membership only. Keep declaration order within it.
  for (const body of solids) owner.get(body)!.push(body);
  return groups;
}
