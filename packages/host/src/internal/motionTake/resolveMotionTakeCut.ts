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
  compiler: AutoMovieCompiler,
  source: Pick<IAutoMovieHostMotionTakeSource, "declarations" | "sequence">,
  selection: IMotionTakeSelection,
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
  const anchored: ReturnType<IAutoMovieCompilerFilm["anchor"]> =
    compiler.film.anchor(
      {
        type: "selection",
        production: prepared.value,
        ...(selection.entry === undefined ? {} : { entry: selection.entry }),
      },
      selection.outputSeconds,
      selection.side,
    );
  warnings.push(...(anchored.warnings ?? []));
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
