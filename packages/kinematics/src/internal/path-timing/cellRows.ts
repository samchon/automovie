import type { ITimingRow } from "./ITimingRow";
import type { ITimingTrack } from "./ITimingTrack";
import { lengthRows } from "./lengthRows";
import { numberRows } from "./numberRows";

/**
 * The bounds of one cell on the squared rates at its two ends.
 *
 * The acceleration and the squared speed of a track are polynomials of the place in the
 * cell. They stay within the range of their Bernstein coefficients, and these are linear
 * in the two squared rates. So the bounds hold in the whole cell and not at its ends
 * alone.
 *
 * @reference TOPP-RA 8a2a9252, cpp/src/toppra/constraint/linear_joint_acceleration.cpp: limits of acceleration as rows in the acceleration of the parameter and its squared rate. Departure: rows at Bernstein coefficients in place of single places.
 */
export function cellRows(
  tracks: readonly ITimingTrack[],
  from: number,
  to: number,
): readonly ITimingRow[] {
  return tracks.flatMap((track: ITimingTrack): readonly ITimingRow[] =>
    track.along ? lengthRows(track, from, to) : numberRows(track, from, to),
  );
}
