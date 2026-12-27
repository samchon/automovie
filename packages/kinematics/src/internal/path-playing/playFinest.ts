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
 * @param limit Greatest meaningful error in the writer's units. Only needed after overflow.
 * @returns Whether the tolerance was not kept, or `null` when even the limit cannot fit.
 */
export function playFinest<Answer extends object>(
  write: (tolerance: number) => Answer | number,
  tolerance: number,
  limit: () => number,
): IFinest<Answer> | null {
  let allowed: number = tolerance;
  let maximum: number | undefined;
  for (;;) {
    const answer: Answer | number = write(allowed);
    if (typeof answer !== "number")
      return { answer, coarse: allowed > tolerance };
    // Required knots survive any relaxation. Try the full extent at most once.
    maximum ??= limit();
    if (allowed >= maximum || allowed === 0) return null;
    const next: number = Math.min(
      maximum,
      allowed * AutoMovieGeometryMath.pow(answer / (SHARE * MOST_PIECES), 4),
    );
    if (next <= allowed) return null;
    allowed = next;
  }
}

/** One successful writing, and whether its original allowance was exceeded. */
interface IFinest<Answer extends object> {
  readonly answer: Answer;
  readonly coarse: boolean;
}
