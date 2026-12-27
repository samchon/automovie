import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IJointPart } from "./IJointPart";
import type { IJointStretch } from "./IJointStretch";
import { curveStretch } from "./curveStretch";
import { cutSeconds } from "./cutSeconds";

/**
 * Cut a time at the knots of some coordinates of one body, and read a cubic only when it is asked.
 *
 * Times in which the body has no curves are left out. A time without length is read once,
 * from the left when the curves end there.
 */
export function cutJoints(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  coordinates: readonly number[],
  interval: IAutoMovieMotionInterval,
): readonly IJointPart[] {
  const parts: IJointPart[] = [];
  for (const own of pieces) {
    const start: number = Math.max(interval.start, own.interval.start);
    const end: number = Math.min(interval.end, own.interval.end);
    if (
      own.body !== body ||
      end < start ||
      (end === start &&
      interval.end > interval.start)
    )
      continue;
    const curves: readonly (IAutoMovieStagedCurve | null)[] = coordinates.map(
      (one: number) => own.coordinates[one]!,
    );
    const cuts: readonly number[] = cutSeconds(curves, { start, end }, []);
    for (let index: number = 1; index < cuts.length; ++index) {
      const part: IAutoMovieMotionInterval = {
        start: cuts[index - 1]!,
        end: cuts[index]!,
      };
      let stretch: IJointStretch | undefined;
      const read = (): IJointStretch => {
        stretch ??= {
          start: part.start,
          seconds: part.end - part.start,
          curves: curves.map(
            (curve: IAutoMovieStagedCurve | null, slot: number): Float64Array =>
              curve === null
                ? Float64Array.of(own.still[coordinates[slot]!]!, 0, 0, 0)
                : curveStretch(curve, part)!.coefficients,
          ),
        };
        return stretch;
      };
      parts.push({ ...part, read });
    }
    if (end === start) break;
  }
  return parts;
}
