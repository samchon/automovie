import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieTolerance,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ContactSlip } from "./ContactSlip";
import type { SlipBend } from "./SlipBend";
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
 * @param unknown Tell the reader when a run or direction could not be determined.
 * @param bend Bound the third rate of the slip. Without it the readings alone decide.
 * @param unproved Tell the reader when a run between two readings could not be ruled out.
 */
export function traceContactSlides(
  slip: ContactSlip,
  knots: readonly number[],
  friction: number,
  tolerance: IAutoMovieTolerance,
  unknown?: () => void,
  bend?: SlipBend,
  unproved?: () => void,
): readonly AutoMovieKinematicsMassMovement.ISlide[] {
  // A direction curve often asks again at exactly the same grid points.
  // Keep only those fixed samples, distinguishing both sides of every knot.
  const grid = new Map<number, { end: number; values: Map<number, IAutoMovieVector3> }>();
  const read: ContactSlip = (stretch, second, sample) => {
    let row = grid.get(stretch.start);
    if (row && Object.is(row.end, stretch.end)) {
      const known = row.values.get(second);
      if (known) return known;
    }
    const value = slip(stretch, second, sample);
    if (value && sample !== undefined) {
      if (!row) {
        row = { end: stretch.end, values: new Map() };
        grid.set(stretch.start, row);
      }
      row.values.set(second, value);
    }
    return value;
  };
  const runs = findSlipRuns(read, knots, tolerance, bend, unproved);
  if (!runs) {
    unknown?.();
    return [];
  }
  return runs.flatMap((
    { from, to, first, last },
  ): readonly AutoMovieKinematicsMassMovement.ISlide[] => {
    const against: IAutoMovieStagedCurve | null = drawStraight((
      stretch,
      second,
    ) => {
      // Beside its ends the slip is a rest, and its direction is the nearest one that it has.
      const one: IAutoMovieVector3 | null = read(stretch, Math.min(Math.max(second, Math.min(first, stretch.end)), Math.max(last, stretch.start)));
      const speed: number = one ? AutoMovieGeometryVector3.length(one) : 0;
      return one && speed > 0 ? [-one.x / speed, -one.y / speed, -one.z / speed] : null;
    }, [from, ...knots.filter((knot) => knot > from && knot < to), to], "place", AutoMovieGeometryMath.radians(tolerance.angle), tolerance.time);
    if (!against) unknown?.();
    return against ? [{ interval: { start: from, end: to }, against, friction }] : [];
  });
}
