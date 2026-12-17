import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelBand,
} from "@automovie/interface";

import { createModelError } from "./createModelError";

/** Refuse an author's value outside its band, or `null` when it lies inside. */
export function admitModelValue(
  family: string,
  name: string,
  value: number,
  band: IAutoMovieModelBand,
): IAutoMovieArchetypeError | null {
  if (
    Number.isFinite(value) &&
    value >= band.minimum &&
    value <= band.maximum &&
    (band.whole !== true || Number.isInteger(value))
  )
    return null;
  return createModelError({
    kind: "parameter",
    archetype: family,
    axis: name,
    value,
    feasible: {
      kind: "range",
      minimum: band.minimum,
      maximum: band.maximum,
      unit: band.unit,
      ...(band.whole === true ? { whole: true } : {}),
    },
    reason: `${name} of ${value} lies outside the band of ${band.source}`,
    fix: `set ${name} inside its band, or leave it out to draw it from the seed`,
  });
}
