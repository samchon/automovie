import { MOST_PIECES } from "../path-playing/MOST_PIECES";

/**
 * Write a curve within a tolerance, or as near to it as a curve can hold.
 *
 * Where it takes too many pieces the tolerance grows. The error of a cubic falls with the fourth
 * power of its seconds, so the fourth power of the count that is too much tells how far. Beyond
 * half of its own size nothing is left of what the curve shows, and it does not fit.
 *
 * @param size Greatest size of what is written.
 * @param write Writes it within a tolerance, or tells how many pieces that takes at least.
 */
export function reachPieces<Pieces extends object>(
  tolerance: number,
  size: number,
  write: (tolerance: number) => Pieces | number,
): IReached<Pieces> {
  for (let allowed: number = tolerance; ; ) {
    const written: Pieces | number = write(allowed);
    if (typeof written !== "number")
      return { pieces: written, tolerance: allowed };
    if (allowed >= size / 2) return { pieces: null, tolerance: allowed };
    const over: number = (written / MOST_PIECES) * (written / MOST_PIECES);
    const next: number = Math.min(
      size / 2,
      allowed * Math.max(HALF, over * over),
    );
    if (next <= allowed) return { pieces: null, tolerance: allowed };
    allowed = next;
  }
}

/** Factor of a tolerance at which cubics take half as many pieces. */
const HALF: number = 16;

/** Pieces with the tolerance that they keep. */
interface IReached<Pieces> {
  /** What was written, or `null` when it does not fit a curve at all. */
  readonly pieces: Pieces | null;

  /** The tolerance that it keeps. */
  readonly tolerance: number;
}
