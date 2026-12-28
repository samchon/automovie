import type { IAutoMovieVector3 } from "@automovie/interface";

import { findIllinoisRoot } from "../numeric-search/findIllinoisRoot";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add, addScaled, dot, length, subtract } from "../vectors/vector3";
import { turnOntoChord } from "./turnOntoChord";

/**
 * Find how strongly a chain of links bends when the place of it that moves the most has gone
 * a stated way from rest.
 *
 * The first bend from rest that reaches the way counts. One that turns the hinges by more
 * than a whole circle in all is not looked for.
 *
 * @param points The ends of the links at rest, one more than there are links.
 * @param weights Degrees of the hinge before each link for each unit of the rate.
 * @param axis Unit direction that the hinges turn about.
 * @param held The fixed link, a fixed hinge and its bisector, or `both`
 *   ends. Only in the last case does just the way across the chord count.
 * @param way Metres.
 */
export function bendRate(
  points: readonly IAutoMovieVector3[],
  weights: readonly number[],
  axis: IAutoMovieVector3,
  held: number | { hinge: number } | "both",
  way: number,
): number {
  const turned: ReturnType<typeof prepareAxisAngle> = prepareAxisAngle(axis);
  const count: number = weights.length;
  const rawPoints: IAutoMovieVector3[] = new Array(count + 1);
  for (let i: number = 0; i <= count; ++i) {
    const point: IAutoMovieVector3 = points[i]!;
    rawPoints[i] = { x: point.x, y: point.y, z: point.z };
  }
  const links: IAutoMovieVector3[] = new Array(count);
  for (let i: number = 0; i < count; ++i)
    links[i] = subtract(rawPoints[i + 1]!, rawPoints[i]!);
  const chord: IAutoMovieVector3 = subtract(rawPoints[count]!, rawPoints[0]!);
  const square: number = dot(chord, chord);
  if (held === "both" && square <= 0)
    throw new RangeError("A part that is held at both ends needs them apart");
  const total: number = weights.reduce(
    (sum, weight) => sum + Math.abs(weight),
    0,
  );
  if (!(total > 0))
    throw new RangeError("A part of one link does not sag: state shorter links or more halvings");

  const anchor: number = held === "both"
    ? 0
    : typeof held === "number"
      ? held
      : held.hinge;
  const anchorPoint: IAutoMovieVector3 = rawPoints[anchor]!;
  const restOffsets: IAutoMovieVector3[] = new Array(count + 1);
  for (let i: number = 0; i <= count; ++i)
    restOffsets[i] = subtract(rawPoints[i]!, anchorPoint);
  const angles: Float64Array = new Float64Array(count);
  const moved: IAutoMovieVector3[] = new Array(count + 1);
  moved[0] = { x: 0, y: 0, z: 0 };

  const farthest = (rate: number): number => {
    let angle: number = 0;
    for (let i: number = 0; i < count; ++i)
      angles[i] = angle += weights[i]! * rate;
    const still: number = held === "both"
      ? 0
      : typeof held === "number"
        ? angles[held]!
        : (angles[anchor - 1]! + angles[anchor]!) / 2;
    for (let i: number = 0; i < count; ++i)
      moved[i + 1] = add(moved[i]!, rotateVector(turned(angles[i]! - still), links[i]!));
    // Held at both ends, the bent chain turns as a whole until its last point is on the line again.
    const back: ReturnType<typeof turned> | null = held === "both"
      ? turned(turnOntoChord(moved[count]!, chord, axis))
      : null;
    const movedAnchor: IAutoMovieVector3 = moved[anchor]!;
    let widest: number = 0;
    for (let i: number = 0; i <= count; ++i) {
      const point: IAutoMovieVector3 = moved[i]!;
      const from: IAutoMovieVector3 = restOffsets[i]!;
      let dist: number;
      if (!back) {
        dist = length(subtract(subtract(point, movedAnchor), from));
      } else {
        const off: IAutoMovieVector3 = subtract(rotateVector(back, point), from);
        dist = length(addScaled(off, chord, -dot(off, chord) / square));
      }
      if (dist > widest) widest = dist;
    }
    return widest;
  };

  const last: number = 360 / total;
  const step: number = last / STEPS;
  // No point goes faster than all hinges together would carry one at the length of the chain. A
  // chain that is held at both ends has no such limit, as it also turns about its first point.
  const speed: number = held === "both"
    ? Infinity
    : (total * Math.PI / 180) * links.reduce((sum, link) => sum + length(link), 0);
  let [low, short]: [number, number] = [0, -way];
  while (low < last) {
    const high: number = Math.min(last, low + Math.max(step, -short / speed));
    const past: number = farthest(high) - way;
    if (past >= 0) {
      const [before, start] = [low, short];
      return findIllinoisRoot(
        (rate) => rate === before ? start : rate === high ? past : farthest(rate) - way,
        before,
        high,
        way * MISS,
        SEARCHES,
      ) ?? high;
    }
    [low, short] = [high, past];
  }
  throw new RangeError("The part is too short to go that far aside");
}

/** Share of the way by which the bend may miss it. It is far below what is drawn, and above the rounding of the links. */
const MISS: number = 1e-12;

/** Steps after which the bracket has no number left in it, however the way grows. */
const SEARCHES: number = 60;

/** Least steps of the bend are 5 degrees, 72 to a whole circle: the way grows evenly within one of them. */
const STEPS: number = 72;
