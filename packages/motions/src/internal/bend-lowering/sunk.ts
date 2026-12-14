import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * How far one leg of a stoop lets the root sink, metres.
 */
export function sunk(
  standing: IAutoMovieVector3,
  lowered: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  deepest: number,
  ratio: number,
): number {
  const start: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    standing,
    ankle,
  );
  const current: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    lowered,
    ankle,
  );
  const initial: number = AutoMovieCoreVector3.dot(start, start);
  const height: number =
    initial +
    (deepest - initial) * ratio -
    current.x * current.x -
    current.z * current.z;
  return height < 0 ? -Infinity : current.y - Math.sqrt(height);
}
