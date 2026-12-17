import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../architecture/building/AutoMovieArchetypeEscalator";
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
 * 115-1 allows 35 degrees only up to a 6 m rise at 0.5 m/s.
 */
export function inclinesEscalator(
  speed: AutoMovieArchetypeEscalator.Speed,
): Record<`${AutoMovieArchetypeEscalator.Incline}`, Option> {
  const value = `${speed}` as const;
  return {
    "27.3": {
      figures: { incline: 27.3 },
      choices: { speed: { value, options: RATINGS } },
    },
    "30": {
      figures: { incline: 30 },
      choices: { speed: { value, options: RATINGS } },
    },
    "35": {
      figures: { incline: 35 },
      bands: { rise: { ...ESCALATOR_BANDS.rise, maximum: 6 } },
      choices: { speed: { value, options: { "0.5": SLOW } } },
    },
  };
}
