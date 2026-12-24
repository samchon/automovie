import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingContinuation,
} from "@automovie/interface";

import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gatherCauses } from "../diagnostics/gatherCauses";
import type { IRatio } from "../edit-clock/IRatio";
import { displayTime } from "../edit-clock/displayTime";
import { stagedBound } from "../staged/stagedBound";
import type { IBinding } from "./IBinding";
import type { IFilmResult } from "./IFilmResult";
import { resolveBound } from "./resolveBound";

/**
 * Compile the scenes that went before a scene, the first one first, and give the
 * motion and the second at which the scene begins.
 *
 * A moment that nothing reaches is told, and the scene goes on from the end of the
 * earlier one. Null remains where the scene right before has no motion.
 */
export function continueScene(
  request: Pick<IAutoMovieCompilerRequest, "staging">,
  before: IBinding["before"],
): IFilmResult<IAutoMovieStagingContinuation, IAutoMovieStagingContinuation | null> {
  const found: IFindings = { errors: [], warnings: [] };
  const continues = before.reduceRight<IAutoMovieStagingContinuation | null>((earlier, { staging, at }, i) => {
    const later: readonly string[] = [
      "scene",
      ...before.slice(0, i).flatMap((): string[] => ["continues", "scene"]),
      "continues",
    ];
    const compiled: IAutoMovieStagingCompilation | null = gatherCauses(
      found,
      "film.bind",
      { segments: [...later, "scene", "staging"], value: staging.id },
      request.staging.compile({ staging, ...(earlier && { continues: earlier }) }),
    );
    return compiled && {
      motion: compiled.motion,
      second: secondOf(compiled, at, [...later, "at"], found),
    };
  }, null);
  return conclude<IAutoMovieStagingContinuation | null>(continues, found);
}

function secondOf(
  compiled: IAutoMovieStagingCompilation,
  bound: IBinding.IEarlier["at"],
  segments: readonly string[],
  found: IFindings,
): number {
  const { end } = compiled.motion.interval;
  const instead: string = `The scene goes on from the end of the earlier one, at ${end} s.`;
  function tell(expected: string, reason: string, fix: string): void {
    found.errors.push(
      filmFinding("film.bind", "edit", segments, bound, expected, `${reason} ${instead}`, fix),
    );
  }
  const before: number = found.errors.length;
  const time: IRatio | null = resolveBound(
    bound,
    (moment): IFilmResult<number> => stagedBound(compiled, moment),
    (errors): void => {
      for (const { expected, reason, fix } of errors)
        tell(expected, reason, fix);
    },
  );
  if (time) return displayTime(time);
  if (found.errors.length === before) tell(
    "A second, a frame or a moment of the earlier scene",
    "Invalid or unrepresentable film instant.",
    "State a second or a frame of at least 0, or a declared moment.",
  );
  return end;
}
