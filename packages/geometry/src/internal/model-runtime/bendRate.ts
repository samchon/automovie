import type { IAutoMovieVector3 } from "@automovie/interface";

import { findIllinoisRoot } from "../numeric-search/findIllinoisRoot";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add, addScaled, dot, length, subtract } from "../vectors/vector3";
import { chordTurn } from "./chordTurn";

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
    let angle: number = held === "both"
      ? chordTurn(points, weights, axis, rate)
      : 0;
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
    const moved: IAutoMovieVector3[] = [points[0]!];
    for (const [i, one] of angles.entries())
      moved.push(add(moved[i]!, rotateVector(turned(one - still), subtract(points[i + 1]!, points[i]!))));
    const shift: IAutoMovieVector3 = subtract(points[anchor]!, moved[anchor]!);
    return Math.max(...moved.map((point, i): number => {
      const off: IAutoMovieVector3 = add(subtract(point, points[i]!), shift);
      return length(held === "both" ? addScaled(off, chord, -dot(off, chord) / square) : off);
    }));
  };

  const step: number = 360 / STEPS / total;
  let k: number = 1;
  while (k <= STEPS && farthest(k * step) < way) ++k;
  if (k > STEPS)
    throw new RangeError("The part is too short to go that far aside");
  return findIllinoisRoot(
    (rate) => farthest(rate) - way,
    (k - 1) * step,
    k * step,
    way * MISS,
    SEARCHES,
  ) ?? k * step;
}

/** Share of the way by which the bend may miss it. It is far below what is drawn, and above the rounding of the links. */
const MISS: number = 1e-12;

/** Steps after which the bracket has no number left in it, however the way grows. */
const SEARCHES: number = 60;

/** Bends that are tried up to a whole circle, 5 degrees apart: the way grows evenly between two of them. */
const STEPS: number = 72;
