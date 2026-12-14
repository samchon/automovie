import {
  IAutoMovieCameraIntent,
  type IAutoMovieGrammarDiagnostic,
  type IAutoMovieNormalizedGrammarShot,
} from "@automovie/interface";

import type { Framing } from "./Framing";
import type { IGrammarShotSizes } from "./IGrammarShotSizes";

/**
 * Files a shot-size finding when either boundary misses the declared size.
 *
 * @param diagnostics Finding list of the read, appended to in filing order.
 * @param shot Normalized shot whose declared size is checked.
 * @param sizes The shot's prepared boundary sizes.
 */
export function inspectShotSize(
  diagnostics: IAutoMovieGrammarDiagnostic[],
  shot: IAutoMovieNormalizedGrammarShot,
  sizes: IGrammarShotSizes,
): void {
  if (shot.primarySubject === null || shot.declaredShotSize === null) return;
  const start: Framing = sizes.start;
  const end: Framing = sizes.end;
  const measured: IAutoMovieCameraIntent["framing"][] = [start, end].flatMap(
    (value: Framing): IAutoMovieCameraIntent["framing"][] =>
      value === null ? [] : [value],
  );
  if (
    measured.length === 0 ||
    measured.every(
      (value: IAutoMovieCameraIntent["framing"]): boolean =>
        value === shot.declaredShotSize,
    )
  )
    return;
  diagnostics.push({
    code: "grammar-shot-size",
    severity: "warning",
    shot: shot.id,
    previousShot: null,
    fact: `shot "${shot.id}" declares ${shot.declaredShotSize} framing but projects "${shot.primarySubject}" as ${start ?? "unmeasurable"} -> ${end ?? "unmeasurable"}`,
    impact:
      "the rendered subject scale does not deliver the authored shot-size hierarchy",
    recovery: `move camera "${shot.id}" to measure as ${shot.declaredShotSize}, change its lens, or correct the declared framing`,
  });
}
