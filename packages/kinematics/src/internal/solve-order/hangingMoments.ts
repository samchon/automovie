import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/**
 * Find the moments that have no second of their own before one contact has its second.
 *
 * One lies at a share between two moments of which one hangs, or stands behind moments that
 * hang and behind no other that a statement names. The end of the staging stays where it is.
 *
 * @returns The numbers of these moments, with the contact itself.
 */
export function hangingMoments(
  { moments, durations }: Pick<IAutoMovieResolvedStaging, "moments" | "durations">,
  contact: number,
): ReadonlySet<number> {
  const before: Map<number, IAutoMovieResolvedDuration[]> = new Map();
  const dependents: Map<number, number[]> = new Map();
  const addDependent = (from: number, to: number): void => {
    let list = dependents.get(from);
    if (list === undefined) {
      list = [];
      dependents.set(from, list);
    }
    list.push(to);
  };
  for (let i: number = 0; i < durations.length; ++i) {
    const one = durations[i]!;
    if (one.least > -Infinity && one.from !== one.to) {
      let list = before.get(one.to);
      if (list === undefined) {
        list = [];
        before.set(one.to, list);
      }
      list.push(one);
      addDependent(one.from, one.to);
    }
  }
  for (let moment: number = 2; moment < moments.length; ++moment) {
    const { second, between } = moments[moment]!;
    if (second !== null || between === null) continue;
    addDependent(between.from, moment);
    addDependent(between.to, moment);
  }
  const hanging: Set<number> = new Set<number>([contact]);
  const queue: number[] = [contact];
  for (let head: number = 0; head < queue.length; ++head) {
    const nexts = dependents.get(queue[head]!);
    if (nexts === undefined) continue;
    for (let i: number = 0; i < nexts.length; ++i) {
      const moment: number = nexts[i]!;
      if (moment <= 1 || hanging.has(moment)) continue;
      const entry = moments[moment]!;
      if (entry.second !== null) continue;
      if (isHung(moment, entry.between)) {
        hanging.add(moment);
        queue.push(moment);
      }
    }
  }
  return hanging;

  function isHung(
    moment: number,
    between: IAutoMovieResolvedStaging["moments"][number]["between"],
  ): boolean {
    if (between !== null)
      return hanging.has(between.from) ||
      hanging.has(between.to);
    const bounds: readonly IAutoMovieResolvedDuration[] = before.get(moment) ??
      [];
    return bounds.some(({ from }): boolean => hanging.has(from)) &&
      bounds.every((
      { from, statement },
    ): boolean => statement === null || hanging.has(from));
  }
}
