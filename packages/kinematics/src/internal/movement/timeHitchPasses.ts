import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionMovementHitch as Hitch,
} from "@automovie/interface";

/** The film seconds of every pass: as stated, or one after another at the stated pace. */
export function timeHitchPasses(
  passes: Context.IData<Hitch["passes"]>,
): readonly Hitch.IPass[] {
  if (!("crossings" in passes)) return passes;
  const { start, pass, crossings } = passes;
  return crossings.map((crossing, i) => ({
    ...crossing,
    start: start + i * pass,
    end: start + (i + 1) * pass,
  }));
}
