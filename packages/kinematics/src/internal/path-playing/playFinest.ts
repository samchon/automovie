import { AutoMovieGeometryMath } from "@automovie/geometry";

import { MOST_PIECES } from "./MOST_PIECES";

/** Share of the most pieces that are taken where the tolerance asks for more than all of them. */
const SHARE: number = 1 / 16;

/**
 * Write curves within a tolerance, or within a greater one where that asks for too many pieces.
 *
 * The error of a cubic falls with the fourth power of the count, so the count tells the
 * tolerance that takes a share of the most pieces.
 *
 * @param write The answer for a tolerance, or the pieces that it would need.
 * @returns Whether the tolerance was not kept, or `null` when no count of pieces keeps any.
 */
export function playFinest<Answer extends object>(
  write: (tolerance: number) => Answer | number, tolerance: number,
): { readonly answer: Answer; readonly coarse: boolean } | null {
  let allowed: number = tolerance;
  // A count is only told above the most pieces, so the tolerance grows at least by 1 / SHARE⁴.
  for (;;) {
    const answer: Answer | number = write(allowed);
    if (typeof answer !== "number")
      return { answer, coarse: allowed > tolerance };
    if (!Number.isFinite(answer)) return null;
    allowed *= AutoMovieGeometryMath.pow(answer / (SHARE * MOST_PIECES), 4);
  }
}
