import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { ESCALATOR_BANDS } from "./ESCALATOR_BANDS";

type Option = IAutoMovieModelOption<AutoMovieArchetypeEscalator.Dimension>;

/** The step band rating that gives each pair of transition radii (KONE 5.9). */
const SLOW: Option = { figures: { upperRadius: 1, lowerRadius: 1 } };

const RATINGS: Readonly<Record<`${AutoMovieArchetypeEscalator.Speed}`, Option>> =
  {
    "0.5": SLOW,
    "0.65": { figures: { upperRadius: 1.5, lowerRadius: 1 } },
    "0.75": { figures: { upperRadius: 2.6, lowerRadius: 2 } },
  };

/**
 * The inclinations, each with the rises and the ratings it is built for. EN
 * 115-1 allows 35 degrees only up to a 6 m rise at 0.5 m/s, so an author who
 * fixes a greater rise or a faster rating is not offered it, and asking for it
 * is refused at `incline`.
 *
 * @param speed The rating the author asks for.
 * @param rise The rise the author fixes, if any.
 */
export function inclinesEscalator(
  speed: AutoMovieArchetypeEscalator.Speed,
  rise: number | undefined,
): Record<`${AutoMovieArchetypeEscalator.Incline}`, Option> {
  const value = `${speed}` as const;
  const steep: boolean =
    AutoMovieCoreModelCompiler.fits(speed, { minimum: 0.5, maximum: 0.5 }) &&
    (rise === undefined || AutoMovieCoreModelCompiler.fits(rise, { maximum: 6 }));
  return {
    "27.3": {
      figures: { incline: 27.3 },
      choices: { speed: { value, options: RATINGS } },
    },
    "30": {
      figures: { incline: 30 },
      choices: { speed: { value, options: RATINGS } },
    },
    ...(steep
      ? {
          "35": {
            figures: { incline: 35 },
            bands: { rise: { ...ESCALATOR_BANDS.rise, maximum: 6 } },
            choices: { speed: { value, options: { "0.5": SLOW } } },
          },
        }
      : {}),
  } as Record<`${AutoMovieArchetypeEscalator.Incline}`, Option>;
}
