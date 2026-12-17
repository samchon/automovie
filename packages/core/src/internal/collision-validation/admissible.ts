import type { IAutoMovieSweptCapsuleCollision } from "@automovie/interface";

/**
 * Check the positive-radius geometry supplied by the source.
 */
export function admissible(
  span: IAutoMovieSweptCapsuleCollision.ISpan,
): boolean {
  return (
    (span.basis === "displayed" || span.basis === "proxy") && span.radius > 0
  );
}
