import type { IAutoMovieMotionHumanPreparedPosture } from "@automovie/interface";

import { HUMAN_BEARING_AXES } from "./HUMAN_BEARING_AXES";
import { HUMAN_BEARING_BINARY64_GRID_POWER } from "./HUMAN_BEARING_BINARY64_GRID_POWER";
import { dyadicUnits } from "./dyadicUnits";

/** Compare the nonconstant powers of two affine or quadratic cells. */
export function shareQuadraticTranslation(
  own: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell,
  theirs: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell,
): boolean {
  if (!HUMAN_BEARING_AXES.some((axis): boolean =>
    own.linear[axis] !== 0 || own.quadratic[axis] !== 0,
  )) return false;
  if (
    !HUMAN_BEARING_AXES.every((axis): boolean => own.quadratic[axis] === theirs.quadratic[axis])
  )
    return false;

  // For Q(t - o)^2 + L(t - o) + C, the film-time linear term is L - 2Qo.
  // Compare its exact dyadic value so rebasing cannot round away a difference.
  const shift: bigint = own.origin === theirs.origin || HUMAN_BEARING_AXES.every((
    axis,
  ): boolean => own.quadratic[axis] === 0)
    ? 0n
    : dyadicUnits(own.origin) - dyadicUnits(theirs.origin);
  return HUMAN_BEARING_AXES.every((axis): boolean => {
    const quadratic: number = own.quadratic[axis];
    const first: number = own.linear[axis];
    const second: number = theirs.linear[axis];
    if (quadratic === 0 || shift === 0n) return first === second;
    const linear: bigint = dyadicUnits(first) - dyadicUnits(second);
    return (linear << HUMAN_BEARING_BINARY64_GRID_POWER) === 2n * dyadicUnits(quadratic) * shift;
  });
}
