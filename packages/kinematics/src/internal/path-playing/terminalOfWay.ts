import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Only a clock that reaches a final step inherits its outgoing hold. */
export function terminalOfWay(
  way: IAutoMovieStagedCurve,
  progress: IAutoMovieStagedCurve,
): Float64Array | undefined {
  if (!way.terminal && !progress.terminal) return undefined;
  const at = new Float64Array(1);
  Cubic.readStagedCurve(progress, progress.times.at(-1)!, "right", at);
  if (!progress.terminal && at[0]! < way.times.at(-1)!) return undefined;
  const terminal = new Float64Array(way.width);
  Cubic.readStagedCurve(way, at[0]!, "right", terminal);
  return terminal;
}
