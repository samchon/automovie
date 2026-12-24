import type { IAutoMovieCompilerFilm } from "@automovie/interface";

/**
 * The outcome that comes first on one way.
 *
 * An unresolved part before a hit counts, because the hit may not be the first
 * one. At one place a found hit counts before an unresolved part.
 */
export function earliestSweep(
  sweeps: readonly IAutoMovieCompilerFilm.ISweep[],
): IAutoMovieCompilerFilm.ISweep {
  let first: IAutoMovieCompilerFilm.ISweep = { type: "clear" };
  for (const sweep of sweeps) {
    const [at, before]: readonly [number, number] = [
      placeOf(sweep),
      placeOf(first),
    ];
    if (
      at < before ||
      (at === before &&
      first.type === "uncertain" &&
      sweep.type !== "uncertain")
    )
      first = sweep;
  }
  return first;
}

/** Share of the way that is known to be free. */
function placeOf(sweep: IAutoMovieCompilerFilm.ISweep): number {
  return sweep.type === "clear"
    ? Infinity
    : sweep.type === "initial-overlap"
      ? 0
      : sweep.type === "hit"
        ? sweep.safeFraction
        : sweep.interval[0];
}
