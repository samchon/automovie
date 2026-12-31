import {
  acosBinary64,
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  writeSineCosine,
} from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import type { IRoutePiece } from "./IRoutePiece";
import type { IRoutePose } from "./IRoutePose";
import { moveRoutePose } from "./moveRoutePose";

const TURN: number = 2 * Math.PI;

/**
 * Greatest miss of a curve at its end, relative to its radius. An arc cosine near its
 * ends keeps half the digits of its cosine.
 */
const MISS: number = Math.sqrt(weldDistance(1));

/** Square of the distance of two centres that are one, in radii. */
const ONE_CIRCLE: number = MISS * MISS;

/**
 * Find the shortest way that goes ahead between two poses with curves of one
 * radius: two parts of a circle with a line between them, or three parts.
 *
 * @reference [Dubins-Curves](https://github.com/AndrewWalker/Dubins-Curves): the six
 *   Dubins words, with headings turning from `+Z` toward `+X`
 * @param course Radians from the body's heading to the way it goes.
 */
export function turnRouteCurves(
  from: IRoutePose,
  to: IRoutePose,
  radius: number,
  course: number,
): readonly IRoutePiece[] {
  const dx: number = to.x - from.x, dz: number = to.z - from.z;
  const d: number = hypotBinary64(dx, dz) / radius;
  const along: number = d > 0 ? atan2Binary64(dx, dz) : 0;
  const alpha: number = wrap(from.heading + course - along), beta: number = wrap(to.heading + course - along);
  const facing: Float64Array = new Float64Array(4);
  writeSineCosine(alpha, facing, 0);
  writeSineCosine(beta, facing, 2);
  const sa: number = facing[0]!, sb: number = facing[2]!;
  const ca: number = facing[1]!, cb: number = facing[3]!, both: number = cosBinary64(alpha - beta);
  const words: IRoutePiece[][] = [];

  // Two circles on one side always have a common line. On one circle it has no
  // length and no direction, and the first part goes all the way.
  const lsl: number = 2 + d * d - 2 * both + 2 * d * (sa - sb);
  const left: number = lsl > ONE_CIRCLE
    ? atan2Binary64(cb - ca, d + sa - sb)
    : beta;
  straight(1, left - alpha, lsl > ONE_CIRCLE ? lsl : 0, 1, beta - left);
  const rsr: number = 2 + d * d - 2 * both + 2 * d * (sb - sa);
  const right: number = rsr > ONE_CIRCLE
    ? atan2Binary64(ca - cb, d - sa + sb)
    : beta;
  straight(-1, alpha - right, rsr > ONE_CIRCLE ? rsr : 0, -1, right - beta);
  const lsr: number = d * d - 2 + 2 * both + 2 * d * (sa + sb);
  if (lsr >= 0) {
    const angle: number = atan2Binary64(-ca - cb, d + sa + sb) -
      atan2Binary64(-2, Math.sqrt(lsr));
    straight(1, angle - alpha, lsr, -1, angle - beta);
  }
  const rsl: number = d * d - 2 + 2 * both - 2 * d * (sa + sb);
  if (rsl >= 0) {
    const angle: number = atan2Binary64(ca + cb, d - sa - sb) -
      atan2Binary64(2, Math.sqrt(rsl));
    straight(-1, alpha - angle, rsl, 1, beta - angle);
  }
  const rlr: number = (6 - d * d + 2 * both + 2 * d * (sa - sb)) / 8;
  if (Math.abs(rlr) <= 1) {
    const middle: number = TURN - acosBinary64(rlr);
    const first: number = wrap(
      alpha - atan2Binary64(ca - cb, d - sa + sb) + middle / 2,
    );
    words.push([
      curve(-first),
      curve(middle),
      curve(-wrap(alpha - beta - first + middle)),
    ]);
  }
  const lrl: number = (6 - d * d + 2 * both + 2 * d * (sb - sa)) / 8;
  if (Math.abs(lrl) <= 1) {
    const middle: number = TURN - acosBinary64(lrl);
    const first: number = wrap(
      -alpha - atan2Binary64(ca - cb, d + sa - sb) + middle / 2,
    );
    words.push([
      curve(first),
      curve(-middle),
      curve(wrap(beta - alpha - first + middle)),
    ]);
  }

  let best: readonly IRoutePiece[] = [];
  let least: number = Infinity;
  for (const word of words) {
    const length: number = word.reduce((sum, piece) => sum + piece.length, 0);
    if (length >= least) continue;
    // Rounding near the ends of a root's range can open a word.
    const end: IRoutePose = word.reduce(
      (pose, piece) => moveRoutePose(pose, piece),
      from,
    );
    if (horizontalDistance(end, to) > MISS * radius * (1 + d)) continue;
    least = length;
    best = word.filter((piece) => piece.length > 0);
  }
  if (least === Infinity) throw new RangeError("No curve joins the two poses.");
  return best;

  function straight(
    first: number,
    one: number,
    square: number,
    last: number,
    two: number,
  ): void {
    words.push([
      curve(first * wrap(one)),
      { course, length: radius * Math.sqrt(square), turn: 0 },
      curve(last * wrap(two)),
    ]);
  }

  function curve(turn: number): IRoutePiece {
    return { course, length: radius * Math.abs(turn), turn };
  }

  function wrap(angle: number): number {
    const turn: number = angle - TURN * Math.floor(angle / TURN);
    // Rounding wraps no turn at all to nearly a whole one.
    return turn > TURN - MISS ? 0 : turn;
  }
}
