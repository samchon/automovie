import type { AutoMovieVector3Tuple, IAutoMovieCurveMath64 } from "@automovie/interface";

import { clone } from "./clone";
import { derivative } from "./derivative";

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
  if (dy <= 0)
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

/**
 * Read an admitted cubic's endpoint derivative.
 *
 * Ordinary endpoint evaluation runs first; endpoint-specific quotient orders
 * run only for unresolved components, so inactive zero-times-overflow terms
 * do not reject a finite difference. A remaining overflow, or a nonzero
 * difference lost to zero, refuses. The public conversion owns its Evidence.
 */
function endpointDerivative(
  span: readonly AutoMovieVector3Tuple[],
  endpoint: 0 | 1,
  dy: number,
): AutoMovieVector3Tuple {
  // The ordinary formula differences the controls and weights them by up to
  // 24 / dy in total; past either bound an inactive term can overflow, so
  // the endpoint difference is read directly instead.
  const largest: number = Math.max(
    ...span.map((control: AutoMovieVector3Tuple): number =>
      Math.max(...control.map(Math.abs)),
    ),
  );
  const ordinary: AutoMovieVector3Tuple | null =
    largest < Number.MAX_VALUE / 24 && largest / dy < Number.MAX_VALUE / 24
      ? derivative(span, endpoint, dy)
      : null;
  const a: AutoMovieVector3Tuple = span[endpoint === 0 ? 0 : 2]!,
    b: AutoMovieVector3Tuple = span[endpoint === 0 ? 1 : 3]!;
  return [0, 1, 2].map((axis: number): number => {
    const delta: number = b[axis]! - a[axis]!;
    // An intermediate difference or quotient can overflow to Infinity, or
    // a tiny width underflow a nonzero difference to zero; each later form
    // reorders the same arithmetic to avoid that rounding.
    function unresolved(candidate: number): boolean {
      return (
        Math.abs(candidate) === Infinity ||
        (candidate === 0 && a[axis] !== b[axis])
      );
    }
    let value: number =
      ordinary === null ? (3 * delta) / dy : ordinary[axis]!;
    if (unresolved(value)) value = (3 * delta) / dy;
    if (unresolved(value)) value = 3 * (delta / dy);
    if (unresolved(value)) value = 3 * (b[axis]! / dy - a[axis]! / dy);
    if (unresolved(value))
      throw new Error("Cubic endpoint derivative is unresolved in binary64");
    return value;
  }) as AutoMovieVector3Tuple;
}
