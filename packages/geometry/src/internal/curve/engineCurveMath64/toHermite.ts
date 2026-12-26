import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveMath64,
} from "@automovie/interface";

import { clone } from "./clone";
import { endpointDerivative } from "./endpointDerivative";

/**
 * Convert four cubic Bernstein controls to endpoint Hermite data.
 *
 * Derivatives are `dP/ds` over a positive chart width. Results are fresh
 * triples.
 */
export function toHermite(
  span: readonly (readonly number[])[],
  dy: number,
): IAutoMovieCurveMath64.IToHermiteResult {
  if (!Number.isFinite(dy) || dy <= 0)
    throw new Error("A positive cubic Hermite chart width is required");
  if (
    span.length !== 4 ||
    !span.every((control: readonly number[]): boolean => control.length === 3)
  )
    throw new Error(
      "Exactly four three-component cubic Bernstein controls are required",
    );
  return {
    start: clone(span[0]!),
    end: clone(span[3]!),
    startDerivative: endpointDerivative(
      span as readonly AutoMovieVector3Tuple[],
      0,
      dy,
    ),
    endDerivative: endpointDerivative(
      span as readonly AutoMovieVector3Tuple[],
      1,
      dy,
    ),
  };
}
