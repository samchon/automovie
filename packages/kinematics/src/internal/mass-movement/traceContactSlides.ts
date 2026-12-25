import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieTolerance,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ContactSlip } from "./ContactSlip";
import { drawStraight } from "./drawStraight";
import { findSlipRuns } from "./findSlipRuns";

/**
 * Tell when a contact slides, and against which direction friction pushes it then.
 *
 * A slip that turns while it goes on has a direction for each second, so it is written in straight
 * pieces within the tolerance of an angle.
 *
 * @param knots Seconds at which the movement of a side begins a new piece, with both ends, rising.
 * @param friction The coefficient in motion.
 */
export function traceContactSlides(
  slip: ContactSlip,
  knots: readonly number[],
  friction: number,
  tolerance: IAutoMovieTolerance,
): readonly AutoMovieKinematicsMassMovement.ISlide[] {
  return (findSlipRuns(slip, knots, tolerance) ?? []).flatMap((
    { from, to, first, last },
  ): readonly AutoMovieKinematicsMassMovement.ISlide[] => {
    const against: IAutoMovieStagedCurve | null = drawStraight((
      stretch,
      second,
    ) => {
      // Beside its ends the slip is a rest, and its direction is the nearest one that it has.
      const one: Vector | null = slip(stretch, Math.min(Math.max(second, Math.min(first, stretch.end)), Math.max(last, stretch.start)));
      const speed: number = one ? V.length(one) : 0;
      return one && speed > 0 ? [-one.x / speed, -one.y / speed, -one.z / speed] : null;
    }, [from, ...knots.filter((knot) => knot > from && knot < to), to], "place", AutoMovieGeometryMath.radians(tolerance.angle), tolerance.time);
    return against ? [{ interval: { start: from, end: to }, against, friction }] : [];
  });
}
