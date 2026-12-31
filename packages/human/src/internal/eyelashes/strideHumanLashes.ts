import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Tell how many steps of a lash one straight piece may take so that all lashes together leave
 * their pieces by at most `gap`.
 *
 * Over `m` steps of length `h`, at each of which the unit direction changes by at most `d`, a
 * lash leaves its chord by at most `h d m^2 / 8`, the sag of the parabola with that change. The
 * greatest number of steps follows from the sum over the lashes.
 *
 * @param lines Stations of every lash, as many on each.
 * @param gap Sum of the greatest distances of all lashes from their pieces.
 */
export function strideHumanLashes(
  lines: readonly (readonly AutoMovieVector3Tuple[])[],
  gap: number,
): number {
  const steps: number = lines[0]!.length - 1;
  let sag: number = 0;
  for (const line of lines) {
    let [longest, sharpest]: [number, number] = [0, 0];
    let before: AutoMovieVector3Tuple | null = null;
    let from: AutoMovieVector3Tuple = line[0]!;
    for (let k: number = 1; k <= steps; ++k) {
      const to: AutoMovieVector3Tuple = line[k]!;
      const step: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(to, from);
      from = to;
      longest = Math.max(longest, AutoMovieGeometrySolidVector.norm(step));
      const way: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(step);
      if (way !== null && before !== null) sharpest = Math.max(sharpest, AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(way, before)));
      before = way ?? before;
    }
    sag += longest * sharpest / 8;
  }
  return sag * steps * steps <= gap ? steps : Math.max(1, Math.floor(Math.sqrt(gap / sag)));
}
