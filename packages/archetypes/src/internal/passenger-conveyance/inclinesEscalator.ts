import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { ESCALATOR_TRANSITIONS as runs } from "./ESCALATOR_TRANSITIONS";

type Option = IAutoMovieModelOption<AutoMovieArchetypeEscalator.Dimension>;

const rise = authoredLimit<AutoMovieArchetypeEscalator.Dimension>(
  "m",
  "The upper floor lies above the lower one.",
);

/**
 * Only the low-rise 0.5 m/s configuration permits a 35 degree incline.
 *
 * @param pitch How deep a step is, metres.
 */
export function inclinesEscalator(
  speed: AutoMovieArchetypeEscalator.Speed,
  pitch: number,
): Readonly<Record<string, Option>> {
  // EN 115-1 horizontal run and transition radii (KONE 5.7 and 5.9).
  const landing = (run: AutoMovieArchetypeEscalator.ITransition) =>
    ({ ...run, flat: run.level * pitch });
  const low: Option = {
    limits: { rise: { ...rise, maximum: runs.threshold } },
    figures: landing(runs.low),
  };
  const ratings: Readonly<Record<string, Option>> = {
    "0.5": {
      choices: {
        storey: {
          options: {
            low,
            high: {
              limits: { rise: { ...rise, minimum: runs.threshold, open: "minimum" } },
              figures: landing(runs.high),
            },
          },
        },
      },
    },
    "0.65": { limits: { rise }, figures: landing(runs[0.65]) },
    "0.75": { limits: { rise }, figures: landing(runs[0.75]) },
  };
  const value = String(speed);
  const choices = { speed: { value, options: ratings } };
  return {
    "27.3": { figures: { incline: 27.3 }, choices },
    "30": { figures: { incline: 30 }, choices },
    "35": {
      figures: { incline: 35 },
      choices: { speed: { value, options: { "0.5": low } } },
    },
  };
}
