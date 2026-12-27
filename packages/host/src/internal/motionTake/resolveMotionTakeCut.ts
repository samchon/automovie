import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import type { IAutoMovieHostMotionTakeSource } from "../../motionTake/IAutoMovieHostMotionTakeSource";
import type { IMotionTakeSelection } from "./IMotionTakeSelection";
import type { IResolvedMotionTakeCut } from "./IResolvedMotionTakeCut";

/**
 * Retain this source independently of subsequent edits to the same sequence.
 *
 * The cut is made of the sound declarations. The errors of the others are among the
 * warnings, at every opening of the take, since each one builds its source again.
 */
export function resolveMotionTakeCut(
  compiler: ICutCompiler,
  source: Pick<IAutoMovieHostMotionTakeSource, "declarations" | "sequence">,
  selection: IMotionTakeSelection,
  mode: "select" | "reopen" = "select",
): IAutoMovieResult<IResolvedMotionTakeCut, IAutoMovieCompilerFinding, AutoMovieHostMotionTake.ICutTimeline | null> {
  const submitted: ReturnType<AutoMovieCompiler["replace"]> =
    compiler.replace(source.declarations);

  const prepared: ReturnType<IAutoMovieCompilerFilm["prepare"]> =
    compiler.film.prepare(source.sequence);
  const warnings: IAutoMovieCompilerFinding[] = [
    ...(submitted.success ? [] : submitted.errors),
    ...(submitted.warnings ?? []),
    ...(prepared.warnings ?? []),
  ];
  if (!prepared.success) return { ...prepared, warnings };
  const cut: AutoMovieHostMotionTake.ICutTimeline = {
    production: prepared.value,
  };
  function select(
    at: IMotionTakeSelection,
  ): ReturnType<IAutoMovieCompilerFilm["anchor"]> {
    const result: ReturnType<IAutoMovieCompilerFilm["anchor"]> = compiler.film.anchor(
      {
        type: "selection",
        production: cut.production,
        ...(at.entry === undefined ? {} : { entry: at.entry }),
      },
      at.outputSeconds,
      at.side,
    );
    warnings.push(...(result.warnings ?? []));
    return result;
  }
  let anchored: ReturnType<IAutoMovieCompilerFilm["anchor"]> = select(
    selection,
  );
  if (!anchored.success && mode === "reopen") {
    // A changed edit may no longer contain the saved occurrence.
    warnings.push(...anchored.errors);
    const { duration } = cut.production;
    anchored = select(selection.outputSeconds < duration
      ? { outputSeconds: selection.outputSeconds, side: "after" }
      : { outputSeconds: duration, side: "before" });
  }
  return anchored.success
    ? {
        success: true,
        value: {
          ...cut,
          occurrence: anchored.value,
          anchor: anchored.value.saved,
        },
        warnings,
      }
    : { ...anchored, value: cut, warnings };
}

interface ICutCompiler extends Pick<AutoMovieCompiler, "replace"> {
  readonly film: Pick<IAutoMovieCompilerFilm, "prepare" | "anchor">;
}
