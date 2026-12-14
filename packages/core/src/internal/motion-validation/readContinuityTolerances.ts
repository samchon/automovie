import type {
  IAutoMovieContinuityTolerances,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { DEFAULT_FACING_TOLERANCE_DEG } from "./DEFAULT_FACING_TOLERANCE_DEG";
import { DEFAULT_POSITION_TOLERANCE } from "./DEFAULT_POSITION_TOLERANCE";

/**
 * Default position/facing tolerance to0.05m/5deg and admit nonnegative
 * values, with facing<=180.
 */
export function readContinuityTolerances(
  position: number | undefined,
  facingDeg: number | undefined,
  root: string,
  collector: IAutoMovieViolationCollector,
): IAutoMovieContinuityTolerances | null {
  const pos: number = position ?? DEFAULT_POSITION_TOLERANCE;
  const facing: number = facingDeg ?? DEFAULT_FACING_TOLERANCE_DEG;
  const badPos: boolean = pos < 0;
  const badFacing: boolean = facing < 0 || facing > 180;
  if (badPos)
    collector.push(
      "range",
      `${root}.positionTolerance`,
      "a position tolerance >= 0 metres",
      position,
    );
  if (badFacing)
    collector.push(
      "range",
      `${root}.facingToleranceDeg`,
      "a facing tolerance in [0, 180] degrees",
      facingDeg,
    );
  if (badPos || badFacing) return null;
  return { position: pos, facingDeg: facing };
}
