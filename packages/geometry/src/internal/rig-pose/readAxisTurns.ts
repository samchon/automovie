import type {
  IAutoMovieQuaternion,
  IAutoMovieRigAxis,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import {
  acosBinary64,
  atan2Binary64,
  hypotBinary64,
} from "../binary64/binary64Operations";
import {
  inverse,
  multiply,
  prepareAxisAngle,
  rotateVector,
} from "../rotation/quaternion";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { nearTurn } from "./nearTurn";
import { twistAbout } from "./twistAbout";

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
  if (!second) return [nearTurn(first, twistOf(first.direction, turn))];
  const [a, b]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
    first.direction,
    second.direction,
  ];
  if (!third) {
    const one: number = angleAbout(a, b, rotateVector(turn, b)) ?? first.rest;
    const left: IAutoMovieQuaternion = multiply(inverse(about(a, one)), turn);
    return [nearTurn(first, one), nearTurn(second, twistOf(b, left))];
  }
  const c: IAutoMovieVector3 = third.direction;
  const constant: number = AutoMovieGeometryVector3.dot(a, b) * AutoMovieGeometryVector3.dot(b, c);
  const cosine: number = AutoMovieGeometryVector3.dot(a, c) - constant;
  const sine: number = AutoMovieGeometryVector3.dot(a, AutoMovieGeometryVector3.cross(b, c));
  const size: number = hypotBinary64(cosine, sine);
  // Two axes along one direction, or the middle one along another one, leave its angle open.
  const middle: readonly number[] = size < SMALL
    ? [second.rest]
    : ((): readonly number[] => {
        const peak: number = atan2Binary64(sine, cosine);
        const share: number = (AutoMovieGeometryVector3.dot(a, rotateVector(turn, c)) - constant) / size;
        const half: number = acosBinary64(Math.min(1, Math.max(-1, share)));
        return [(peak + half) * RAD2DEG, (peak - half) * RAD2DEG];
      })();
  let best: readonly number[] = [];
  let [least, way]: [number, number] = [Infinity, Infinity];
  for (const angle of middle) {
    const between: IAutoMovieQuaternion = about(b, angle);
    const one: number | null = angleAbout(
      a,
      rotateVector(between, c),
      rotateVector(turn, c),
    );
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
    const found: readonly number[] = axes.map((axis, index) =>
      nearTurn(axis, read[index]!),
    );
    const past: number = found.reduce(
      (sum, value, index) => sum + outside(axes[index]!, value),
      0,
    );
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

/** Length below which a direction in a plane is only rounding and tells no angle. */
const SMALL: number = 1e-9;

/** One axis as this reader needs it. */
type ITurnAxis = Pick<IAutoMovieRigAxis, "direction" | "range" | "rest">;

function about(
  direction: IAutoMovieVector3,
  degrees: number,
): IAutoMovieQuaternion {
  return prepareAxisAngle(direction)(degrees);
}

/** Turn about a unit direction that brings one vector over another one, or `null` for one along it. */
function angleAbout(
  axis: IAutoMovieVector3,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): number | null {
  const [start, end]: readonly IAutoMovieVector3[] = [from, to].map((one) =>
    AutoMovieGeometryVector3.addScaled(one, axis, -AutoMovieGeometryVector3.dot(one, axis)),
  ) as [IAutoMovieVector3, IAutoMovieVector3];
  if (AutoMovieGeometryVector3.length(start!) < SMALL || AutoMovieGeometryVector3.length(end!) < SMALL) return null;
  return atan2Binary64(AutoMovieGeometryVector3.dot(axis, AutoMovieGeometryVector3.cross(start!, end!)), AutoMovieGeometryVector3.dot(start!, end!)) *
    RAD2DEG;
}

function twistOf(axis: IAutoMovieVector3, turn: IAutoMovieQuaternion): number {
  return twistAbout(axis, turn) * RAD2DEG;
}

function outside({ range }: ITurnAxis, degrees: number): number {
  return range ? Math.max(0, range.least - degrees, degrees - range.most) : 0;
}
