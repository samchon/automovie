import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/**
 * Numbers of the moments whose second nobody states.
 *
 * A second is stated when it is given, when it lies at a share between two stated ones, or
 * when a fixed or a wanted duration leads to it from a stated one. All others follow from
 * bounds and limits alone and may come later than the plan says.
 */
export function listFree(
  { moments, durations }: Pick<IAutoMovieResolvedStaging, "moments" | "durations">,
): ReadonlySet<number> {
  const stated: Set<number> = new Set(
    moments.flatMap(({ second }, number) => (number === 0 || second !== null
      ? [number]
      : [])),
  );
  for (let before: number = -1; before !== stated.size; ) {
    before = stated.size;
    for (const [number, { between }] of moments.entries())
      if (
        between !== null &&
        stated.has(between.from) &&
        stated.has(between.to)
      )
        stated.add(number);
    for (const duration of durations)
      if (
        isStated(duration) &&
        (stated.has(duration.from) ||
        stated.has(duration.to))
      )
        stated.add(duration.from).add(duration.to);
  }
  return new Set(
    Array.from(moments.keys()).filter((number) => !stated.has(number)),
  );
}

/** Whether an author says how long a duration is. One that a distance decides is found later. */
function isStated(
  { least, most, prefers }: IAutoMovieResolvedDuration,
): boolean {
  return least === most ||
    typeof prefers === "number" ||
    (prefers !== null &&
    prefers.type === "curve");
}
