import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedMass,
} from "@automovie/interface";

/**
 * Find the second since which nothing bears a body, or `null` when something bears it just
 * before a given second or when its common mass was not solved.
 *
 * Several movements of one common mass may follow each other without a load between them, as
 * where a push from outside changes, so the first of them counts.
 */
export function freeSince(
  masses: readonly IAutoMovieResolvedMass[],
  body: number,
  second: number,
): number | null {
  const free: readonly IAutoMovieMotionInterval[] = masses
    .filter(({ bodies, loads }: IAutoMovieResolvedMass): boolean => loads.length === 0 && bodies.includes(body))
    .map(({ interval }: IAutoMovieResolvedMass): IAutoMovieMotionInterval => interval);
  let since: number = second;
  for (;;) {
    const before: IAutoMovieMotionInterval | undefined = free.find(
      ({ start, end }): boolean => start < since && since <= end,
    );
    if (before === undefined) return since < second ? since : null;
    since = before.start;
  }
}
