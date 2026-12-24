import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingBound,
  IAutoMovieStagingScalar,
} from "@automovie/interface";

import type { IMeasureBound } from "./IMeasureBound";
import type { IMeasureBounds } from "./IMeasureBounds";
import type { StatementWalk } from "./StatementWalk";
import { boundKeys } from "./boundKeys";
import { boundNumber } from "./boundNumber";

/** Take the bounds of a measure, whose curves have their keys at moments of the statement. */
export function walkBounds(
  walk: StatementWalk,
  seconds: Float64Array,
  { least, most }: AutoMovieResolvedNumbers<IAutoMovieStagingBound>,
): IMeasureBounds {
  const read = (
    scalar: AutoMovieResolvedNumbers<IAutoMovieStagingScalar> | undefined,
  ): IMeasureBound | null => {
    if (scalar === undefined) return null;
    if (typeof scalar === "number") return boundNumber(scalar);
    return boundKeys(
      scalar.keys.map(({ value, rate }) => ({
        second: seconds[walk.moment()]!,
        value,
        rate: rate ?? null,
      })),
    );
  };
  const lower: IMeasureBound | null = read(least);
  return { least: lower, most: read(most) };
}
