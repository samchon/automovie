import type { IAutoMovieModelLimit, AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import { authoredLimit } from "../authored-measures/authoredLimit";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";

/** Ask for each measurement that the selected specimen must supply in place of a catalogue row. */
export function specimenPart<D extends string>(
  family: string,
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  input: Readonly<Partial<Record<D, IStandingBodies.Measure>>>,
  build: (sizes: Readonly<Record<D, IStandingBodies.Measure>>) => IAutoMoviePartAssembly,
): IAutoMoviePartAssembly {
  const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = {};
  for (const key in units)
    if (Object.hasOwn(units, key))
      limits[key] = authoredLimit<D>(units[key], `A specimen states its ${key}.`);
  return declareDrawnPart<D>({ family, units, limits }, input, build);
}
