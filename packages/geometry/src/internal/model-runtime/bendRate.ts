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
  const links: readonly IAutoMovieVector3[] = weights.map((_, i) =>
    subtract(points[i + 1]!, points[i]!),
  );
  const chord: IAutoMovieVector3 = subtract(points.at(-1)!, points[0]!);
  const square: number = dot(chord, chord);
  if (held === "both" && square <= 0)
    throw new RangeError("A part that is held at both ends needs them apart");
  const total: number = weights.reduce(
    (sum, weight) => sum + Math.abs(weight),
    0,
  );
  if (!(total > 0))
    throw new RangeError("A part of one link does not sag: state shorter links or more halvings");

  const farthest = (rate: number): number => {
    const angles: number[] = [];
    let angle: number = 0;
    for (const weight of weights) angles.push(angle += weight * rate);
    const anchor: number = held === "both"
      ? 0
      : typeof held === "number"
        ? held
        : held.hinge;
    const still: number = held === "both"
      ? 0
      : typeof held === "number"
        ? angles[held]!
        : (angles[anchor - 1]! + angles[anchor]!) / 2;
    const moved: IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }];
    for (const [i, one] of angles.entries())
      moved.push(add(moved[i]!, rotateVector(turned(one - still), links[i]!)));
    // Held at both ends, the bent chain turns as a whole until its last point is on the line again.
    const back: ReturnType<typeof turned> | null = held === "both"
      ? turned(turnOntoChord(moved.at(-1)!, chord, axis))
      : null;
    return Math.max(...moved.map((point, i): number => {
      const from: IAutoMovieVector3 = subtract(points[i]!, points[anchor]!);
      if (!back) return length(subtract(subtract(point, moved[anchor]!), from));
      const off: IAutoMovieVector3 = subtract(rotateVector(back, point), from);
      return length(addScaled(off, chord, -dot(off, chord) / square));
    }));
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
