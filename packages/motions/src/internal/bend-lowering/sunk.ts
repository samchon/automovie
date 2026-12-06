import { AutoMovieEngineVector3 } from "@automovie/engine";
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
  const start: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    standing,
    ankle,
  );
  const current: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    lowered,
    ankle,
  );
  const initial: number = AutoMovieEngineVector3.dot(start, start);
  const height: number =
    initial +
    (deepest - initial) * ratio -
    current.x * current.x -
    current.z * current.z;
  return height < 0 ? -Infinity : current.y - Math.sqrt(height);
}
