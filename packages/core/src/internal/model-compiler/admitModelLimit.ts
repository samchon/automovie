import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { createModelError } from "./createModelError";

/** Refuse an author's value outside its limit, or `null` when it lies inside. */
export function admitModelLimit(
  family: string,
  name: string,
  value: number,
  limit: IAutoMovieModelLimit,
): IAutoMovieArchetypeError | null {
  const { minimum, maximum, open, unit, source } = limit;
  const lower: boolean = open === "minimum" || open === "both";
  const upper: boolean = open === "maximum" || open === "both";
  const above: boolean =
    minimum === null || (lower ? value > minimum : value >= minimum);
  const below: boolean =
    maximum === null || (upper ? value < maximum : value <= maximum);
  if (above && below) return null;
  return createModelError({
    kind: "parameter",
    archetype: family,
    axis: name,
    value,
    feasible: {
      kind: "range",
      minimum,
      maximum,
      unit,
      ...(open === undefined ? {} : { open }),
    },
    reason: `${name} of ${value} lies outside the limit of ${source}`,
    fix: `set ${name} within its limit, or leave it out`,
  });
}
