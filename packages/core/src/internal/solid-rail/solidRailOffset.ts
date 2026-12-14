import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { SOLID_RAIL_ROUNDING } from "./SOLID_RAIL_ROUNDING";
import { SOLID_RAIL_STEPS } from "./SOLID_RAIL_STEPS";
import { solidRailSolveOffset } from "./solidRailSolveOffset";

/**
 * Solve the chart distance along `along` reaching chord `width` from `from`.
 *
 * Lengths are in mm. The first guess is `start` or `width` over world speed;
 * a failed offset returns null, and an accepted residual takes one final
 * unchecked Newton update.
 */
export function solidRailOffset(
  along: (l: number) => IAutoMovieSolidSurface.IJet | null,
  d: readonly [number, number],
  from: Readonly<AutoMovieVector3Tuple>,
  width: number,
  start?: number,
): number | null {
  return solidRailSolveOffset(
    along,
    d,
    from,
    width,
    SOLID_RAIL_STEPS,
    SOLID_RAIL_ROUNDING,
    start,
  );
}
