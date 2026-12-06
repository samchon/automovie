import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Move an axis-aligned box by an offset, metres.
 *
 * @param bounds The box.
 * @param offset The displacement.
 * @returns The box with both corners moved by `offset`.
 */
export function translateHumanGroupBounds(
  bounds: IAutoMoviePhysicalShapeBounds.IResult,
  offset: IAutoMovieVector3,
): IAutoMoviePhysicalShapeBounds.IResult {
  return {
    min: AutoMovieEngineVector3.add(bounds.min, offset),
    max: AutoMovieEngineVector3.add(bounds.max, offset),
  };
}
