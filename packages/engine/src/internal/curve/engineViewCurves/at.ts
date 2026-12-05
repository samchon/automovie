import type { IAutoMovieLoftSectionFrame, IAutoMovieResult, IAutoMovieViewCurves, IAutoMovieViewOutline, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieEngineViewOutlineRead } from "../../../geometry/AutoMovieEngineViewOutlineRead";

/** Locate one source edge; invalid input stays an explicit failure. */
export function at(
  curve: IAutoMovieViewCurves.ICurve,
  axis: IAutoMovieViewPart["axis"],
  station: number,
): IAutoMovieResult<IAutoMovieViewCurves.IReading> {
  if (curve.outline === null)
    return {
      success: false,
      reason: `${curve.name} has no admitted source outline`,
    };
  const result: IAutoMovieResult<IAutoMovieViewOutline.IReading> =
    AutoMovieEngineViewOutlineRead.at(curve.outline, station);
  if (!result.success)
    return { success: false, reason: `${curve.name}: ${result.reason}` };
  const scalar: IAutoMovieViewOutline.IReading = result.value;
  let frame: IAutoMovieLoftSectionFrame;
  try {
    frame = axis.at(station);
  } catch (error: unknown) {
    return {
      success: false,
      reason: `${curve.name} at ${station}: the actual source axis failed: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`,
    };
  }
  const direction: readonly number[] = frame[curve.direction];
  const point: [number, number, number] = [0, 1, 2].map(
    (c: number): number => frame.origin[c]! + scalar.value * direction[c]!,
  ) as [number, number, number];
  return { success: true, value: { scalar, frame, point } };
}
