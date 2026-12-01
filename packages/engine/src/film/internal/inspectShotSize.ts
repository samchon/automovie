import type {
  IAutoMovieGrammarDiagnostic,
  IAutoMovieNormalizedGrammarShot,
} from "@automovie/interface";
import { IAutoMovieCameraIntent } from "@automovie/interface";
import type { Framing } from "./Framing";
import type { ShotSizeOf } from "./ShotSizeOf";

/*
 * Files a shot-size finding when either boundary misses the declared size.
 */
export function inspectShotSize(
  diagnostics: IAutoMovieGrammarDiagnostic[],
  shot: IAutoMovieNormalizedGrammarShot,
  sizeOf: ShotSizeOf,
): void {
  if (shot.primarySubject === null || shot.declaredShotSize === null) return;
  const start: Framing = sizeOf(shot, "start");
  const end: Framing = sizeOf(shot, "end");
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
