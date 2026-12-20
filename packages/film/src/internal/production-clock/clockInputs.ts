import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFinding,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";

export function clockInputs(
  terms: readonly (readonly [string, number, number?, number?])[],
): IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] {
  const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
  for (const [name, value, minimum = 1, index] of terms)
    if (!Number.isSafeInteger(value) || value < minimum)
      errors.push(filmFinding(
        "film.clock", "clock", index === undefined ? [name] : [name, index],
        value, minimum === 0 ? "A nonnegative safe integer" : "A positive safe integer",
        "The clock needs an exact integer in its domain.",
        `Use a whole value from ${minimum} to ${Number.MAX_SAFE_INTEGER}.`,
      ));
  return errors;
}
