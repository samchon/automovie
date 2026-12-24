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
  const before: Map<number, IAutoMovieResolvedDuration[]> = new Map<number, IAutoMovieResolvedDuration[]>();
  for (const one of durations)
    if (one.least > -Infinity && one.from !== one.to)
    before.set(one.to, [...(before.get(one.to) ?? []), one]);
  const hanging: Set<number> = new Set<number>([contact]);
  for (let size: number = 0; size !== hanging.size;) {
    size = hanging.size;
    moments.forEach(({ second, between }, moment: number): void => {
      if (
        moment > 1 && second === null && hanging.has(moment) === false && isHung(moment, between)
      )
        hanging.add(moment);
    });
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
