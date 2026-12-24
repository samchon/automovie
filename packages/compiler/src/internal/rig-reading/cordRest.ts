import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** The share of a length that counts as rounding. */
const ROUNDING: number = 1e-9;

/**
 * Lay a cord between two places, in pieces of one length that add up to its own. It is
 * `null` when the cord is too short.
 *
 * A slack cord hangs in an even arc below the line between its ends, and one between two
 * places above each other hangs to the side of `+Z`. The `n` pieces turn by the same
 * angle. Their half turn `φ` follows from the share of the length that the distance is,
 * `sin φ / (n sin(φ / n))`, which falls from 1 to 0 as `φ` goes from nothing to a full
 * half circle.
 */
export function cordRest(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  length: number,
  pieces: number,
): readonly IAutoMovieVector3[] | null {
  const span: number = AutoMovieGeometryVector3.distance(from, to);
  if (length < span * (1 - ROUNDING)) return null;
  const slack: boolean = length > span * (1 + ROUNDING);
  const half: number = slack
    ? AutoMovieGeometryMath.bracketedBisection(
      (angle) => Math.sin(angle) / (pieces * Math.sin(angle / pieces)) > span / length, 0, Math.PI, Number.EPSILON,
    )
    : 0;
  const along: IAutoMovieVector3 = span > length * ROUNDING
    ? AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(to, from), 1 / span)
    : { x: 1, y: 0, z: 0 };
  const down: IAutoMovieVector3 = squareTo(along, { x: 0, y: -1, z: 0 }) ?? squareTo(along, { x: 0, y: 0, z: 1 })!;
  const piece: number = (slack ? length : span) / pieces;
  const points: IAutoMovieVector3[] = [from];
  for (let index: number = 0; index < pieces - 1; ++index) {
    const angle: number = half * (1 - (2 * index + 1) / pieces);
    points.push(AutoMovieGeometryVector3.addScaled(
      AutoMovieGeometryVector3.addScaled(points[index]!, along, piece * Math.cos(angle)), down, piece * Math.sin(angle),
    ));
  }
  return [...points, to];
}

/** The part of a direction that is square to a unit direction, as a unit, or `null` where both are one line. */
function squareTo(unit: IAutoMovieVector3, direction: IAutoMovieVector3): IAutoMovieVector3 | null {
  const rest: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
    direction, unit, 0 - AutoMovieGeometryVector3.dot(direction, unit),
  );
  const size: number = AutoMovieGeometryVector3.length(rest);
  return size > ROUNDING ? AutoMovieGeometryVector3.scale(rest, 1 / size) : null;
}
