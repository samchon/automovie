import type {
  IAutoMovieQuaternion,
  IAutoMovieRigAxis,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { acosBinary64, atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";
import {
  inverse,
  multiply,
  prepareAxisAngle,
  rotateVector,
} from "../rotation/quaternion";

const DEGREE: number = 180 / Math.PI;

/** Length below which a direction in a plane is only rounding and tells no angle. */
const SMALL: number = 1e-9;

/** One axis as this reader needs it. */
type ITurnAxis = Pick<IAutoMovieRigAxis, "direction" | "range" | "rest">;

/**
 * Read a turn as turns about up to three axes, one carried by the other, degrees.
 *
 * The axes need not be square to each other. With `R = R1 R2 R3` the angle of the middle axis
 * follows from `a1 · R a3 = A cos + B sin + C`, which has two solutions, and the other two are
 * angles in the planes square to `a1` and to `a3`. Of both solutions the one counts that leaves
 * the ranges by less, then the one nearer to the rest. Where the first axis comes to lie along
 * the third one, only their sum or difference is known, and the third keeps its rest.
 *
 * A turn that the axes cannot make, because there are fewer than three or because they are not
 * square to each other, is read at the nearest angle of the middle axis.
 *
 * @reference Piovan and Bullo, "On coordinate-free rotation decomposition: Euler angles about
 * arbitrary axes", IEEE Transactions on Robotics 28(3), 2012: the three steps.
 */
export function readAxisTurns(
  axes: readonly ITurnAxis[],
  turn: IAutoMovieQuaternion,
): readonly number[] {
  const [first, second, third] = axes;
  if (!first) return [];
  if (!second) return [near(first, twistOf(first.direction, turn))];
  const [a, b]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
    first.direction,
    second.direction,
  ];
  if (!third) {
    const one: number = angleAbout(a, b, rotateVector(turn, b)) ?? first.rest;
    const left: IAutoMovieQuaternion = multiply(inverse(about(a, one)), turn);
    return [near(first, one), near(second, twistOf(b, left))];
  }
  const c: IAutoMovieVector3 = third.direction;
  const constant: number = V.dot(a, b) * V.dot(b, c);
  const cosine: number = V.dot(a, c) - constant;
  const sine: number = V.dot(a, V.cross(b, c));
  const size: number = hypotBinary64(cosine, sine);
  // Two axes along one direction, or the middle one along another one, leave its angle open.
  const middle: readonly number[] = size < SMALL
    ? [second.rest]
    : ((): readonly number[] => {
        const peak: number = atan2Binary64(sine, cosine);
        const share: number = (V.dot(a, rotateVector(turn, c)) - constant) / size;
        const half: number = acosBinary64(Math.min(1, Math.max(-1, share)));
        return [(peak + half) * DEGREE, (peak - half) * DEGREE];
      })();
  let best: readonly number[] = [];
  let [least, way]: [number, number] = [Infinity, Infinity];
  for (const angle of middle) {
    const between: IAutoMovieQuaternion = about(b, angle);
    const one: number | null = angleAbout(a, rotateVector(between, c), rotateVector(turn, c));
    const read: readonly number[] = one === null
      ? [
          twistOf(
            a,
            multiply(turn, inverse(multiply(between, about(c, third.rest)))),
          ),
          angle,
          third.rest,
        ]
      : [
          one,
          angle,
          twistOf(c, multiply(inverse(multiply(about(a, one), between)), turn)),
        ];
    const found: readonly number[] = axes.map((axis, index) => near(axis, read[index]!));
    const past: number = found.reduce((sum, value, index) => sum + outside(axes[index]!, value), 0);
    const far: number = found.reduce(
      (sum, value, index) => sum + Math.abs(value - axes[index]!.rest),
      0,
    );
    // Both solutions are equal where the middle axis is at the end of its way.
    if (past > least + SMALL || (past > least - SMALL && far >= way)) continue;
    [best, least, way] = [found, past, far];
  }
  return best;
}

function about(direction: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion {
  return prepareAxisAngle(direction)(degrees);
}

/** Turn about a unit direction that brings one vector over another one, or `null` for one along it. */
function angleAbout(
  axis: IAutoMovieVector3,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): number | null {
  const [start, end]: readonly IAutoMovieVector3[] = [from, to].map((one) =>
    V.addScaled(one, axis, -V.dot(one, axis)),
  ) as [IAutoMovieVector3, IAutoMovieVector3];
  if (V.length(start!) < SMALL || V.length(end!) < SMALL) return null;
  return atan2Binary64(V.dot(axis, V.cross(start!, end!)), V.dot(start!, end!)) * DEGREE;
}

/** The part of a turn about a unit direction that leaves a swing square to it. */
function twistOf(axis: IAutoMovieVector3, turn: IAutoMovieQuaternion): number {
  return 2 * atan2Binary64(V.dot(axis, turn), turn.w) * DEGREE;
}

/** The same turn as an angle that lies in the range where one does, else nearest to the rest. */
function near({ range, rest }: ITurnAxis, degrees: number): number {
  const angle: number = degrees - 360 * Math.round((degrees - rest) / 360);
  if (!range || (angle >= range.least && angle <= range.most)) return angle;
  return (
    [angle - 360, angle + 360].find((one) => one >= range.least && one <= range.most) ?? angle
  );
}

function outside({ range }: ITurnAxis, degrees: number): number {
  return range ? Math.max(0, range.least - degrees, degrees - range.most) : 0;
}
