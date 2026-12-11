import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import type { IAutoMovieResult, IAutoMovieGeometryError } from "@automovie/interface";

/**
 * Read each quarter's ordered split points.
 *
 * A single split becomes a one-point list. A source declaring both forms is
 * refused.
 */
export function lists<T>(
  splits: readonly T[] | undefined,
  pieces: readonly (readonly T[])[] | undefined,
): IAutoMovieResult<(readonly T[])[] | undefined, IAutoMovieGeometryError> {
  if (splits !== undefined && pieces !== undefined)
    return refuseGeometry("surface", "the source declares both one split per quarter and a split list per quarter");
  if (splits !== undefined)
    return { success: true, value: splits.map((split: T): T[] => [split]) };
  return {
    success: true,
    value: pieces?.map((list: readonly T[]): readonly T[] => list),
  };
}
