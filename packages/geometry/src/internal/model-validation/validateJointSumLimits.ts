import type {
  IAutoMovieJointSumLimit,
  IAutoMovieSkeleton,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/**
 * Report the shared joint limits that no pose can be read against: a sum
 * without terms, a term without weight, and bounds that are missing, inverted or
 * not in rising order.
 */
export function validateJointSumLimits(
  skeleton: Pick<IAutoMovieSkeleton, "sumLimits">,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  (skeleton.sumLimits ?? []).forEach((limit, i): void => {
    const own: string = `${path}.sumLimits[${i}]`;
    if (limit.of.length === 0)
      collector.push("range", `${own}.of`, "at least one term", limit.of);
    for (const key of ["of", "by"] as const)
      (limit[key] ?? []).forEach(
        ({ weight }: IAutoMovieJointSumLimit.ITerm, k: number): void => {
          if (weight === 0 || !Number.isFinite(weight))
            collector.push(
              "range",
              `${own}.${key}[${k}].weight`,
              "a finite weight other than zero",
              weight,
            );
        },
      );
    if (limit.bounds.length === 0)
      collector.push("range", `${own}.bounds`, "at least one entry", limit.bounds);
    limit.bounds.forEach((
      bound: IAutoMovieJointSumLimit.IBound,
      k: number,
    ): void => {
      if (!(bound.min <= bound.max))
        collector.push(
          "range",
          `${own}.bounds[${k}]`,
          `min must be <= max, but was [${bound.min}, ${bound.max}]`,
          bound,
        );
      if (k > 0 && !(bound.at > limit.bounds[k - 1]!.at))
        collector.push(
          "range",
          `${own}.bounds[${k}].at`,
          "a value above the entry before",
          bound.at,
        );
    });
  });
}
