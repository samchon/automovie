import {
  AutoMovieGeometryRotationOperations as Rotations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieMotionHumanHand as Hand,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IClosingDigit } from "../finger-closure/IClosingDigit";
import type { IClosingHand } from "../finger-closure/IClosingHand";
import type { IFingerJoining } from "../finger-closure/IFingerJoining";
import { linkPose } from "../finger-closure/linkPose";
import { motionFailure } from "../motion/motionFailure";

type Digit = Motion.IPowerDigit["digit"];

/** The fingers from the side of the thumb on. */
const FINGERS = ["Index", "Middle", "Ring", "Little"] as const satisfies readonly Digit[];

/**
 * Work out how the fingers of a hand make room for those of the hand that it joins.
 *
 * Interlaced fingers lie side by side in one row, those of the two hands in turn,
 * each touching the next. The row is centred on the knuckles of both hands, and each
 * finger is spread until the middle of its first segment is on its place there. Both
 * hands find the same row from their knuckles, whichever closes first.
 *
 * @param hand The closing hand.
 * @param other The hand that it joins.
 * @param knuckles The knuckles of that hand in the frame of the closing hand, from the index finger on.
 * @param first Whether the index finger of the closing hand lies outermost.
 */
export function joinFingers(
  joining: Hand.Joining,
  hand: IClosingHand,
  other: IClosingHand,
  knuckles: readonly Vector[],
  first: boolean,
): IAutoMovieResult<IFingerJoining, IAutoMovieCompilerFinding, null> {
  if (joining.type === "wrapped") return { success: true, value: {} };
  const radius = (of: IClosingHand, name: Digit): number => of.digits.get(name)!.links[0]!.radius;
  if (joining.type === "hooked") {
    const named: readonly string[] | undefined = joining.digits;
    return { success: true, value: { hooks: new Map(FINGERS
      .filter((name) => !named || named.includes(name.toLowerCase())).map((name) => [name, radius(other, name)])) } };
  }

  /** The first segment of a finger that is straight and spread this far. */
  const reach = ({ links, place }: IClosingDigit, abduction: number): readonly [Vector, Vector] =>
    place(links.map((link, i) => linkPose(link, 0, i === 0 ? abduction : 0)))[0]!;
  const own = FINGERS.map((name) => {
    const digit: IClosingDigit = hand.digits.get(name)!;
    return { digit, name, base: reach(digit, 0)[0] };
  });
  const across: Vector = V.normalize(V.subtract(own.at(-1)!.base, own[0]!.base));
  if (V.dot(V.subtract(knuckles.at(-1)!, knuckles[0]!), across) <= 0)
    return motionFailure("motion.hand", "conflict", hand.side, "two hands with their thumbs on the same side",
      "The fingers of the two hands run in opposite orders.", ["fingers"]);

  const row = FINGERS.flatMap((name) => {
    const mine = { mine: true, name, radius: radius(hand, name) };
    const theirs = { mine: false, name, radius: radius(other, name) };
    return first ? [mine, theirs] : [theirs, mine];
  });
  const width: number = row.reduce((sum, item) => sum + 2 * item.radius, 0);
  const bases: readonly Vector[] = [...own.map(({ base }) => base), ...knuckles];
  let edge: number = bases.reduce((sum, base) => sum + V.dot(base, across), 0) / bases.length - width / 2;
  const places: Map<Digit, number> = new Map();
  for (const item of row) {
    if (item.mine) places.set(item.name, edge + item.radius);
    edge += 2 * item.radius;
  }

  const aside: Map<Digit, number> = new Map();
  for (const { digit, name, base } of own) {
    const { min, max } = digit.links[0]!.abduction;
    if (min === max) continue;
    /** The middle of the first segment from the knuckle, across the hand and along the finger. */
    const middle = (abduction: number): readonly [number, number] => {
      const [from, to] = reach(digit, abduction);
      const arm: Vector = V.subtract(V.prepareLerp(from, to)(0.5), base);
      const sideways: number = V.dot(arm, across);
      return [sideways, V.length(V.addScaled(arm, across, -sideways))];
    };
    const [low, lowAlong] = middle(min);
    const [high, highAlong] = middle(max);
    const length: number = Math.hypot(low, lowAlong);
    const wanted: number = Math.asin(Math.min(1, Math.max(-1, (places.get(name)! - V.dot(base, across)) / length)));
    // Straight, the finger turns in the plane of the palm by just its abduction.
    const turned: number = Math.atan2(high, highAlong) > Math.atan2(low, lowAlong) ? 1 : -1;
    aside.set(name, min + turned * (wanted - Math.atan2(low, lowAlong)) * Rotations.RAD2DEG);
  }
  return { success: true, value: { aside } };
}
