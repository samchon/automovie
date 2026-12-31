import type { IAutoMovieVector3 } from "@automovie/interface";

import { logBinary64 } from "../binary64/binary64Operations";
import { roundingBound } from "../scalar-arithmetic/roundingBound";
import { addScaled, distance, dot, length, normalize, scale, subtract } from "../vectors/vector3";
import type { IHangingSpan } from "./IHangingSpan";
import type { ILineContact } from "./ILineContact";
import type { IPreparedHangingContact } from "./IPreparedHangingContact";

/**
 * Whether both places where a hanging line leaves its supports lie within `reach` of exact ones,
 * measured along the arcs, metres.
 *
 * An exact pair lies on the two arcs, or on their continuation, and spends the same length. There
 * the line touches the tangent plane of each support, or clears it where no arc is added.
 *
 * The answer holds for the whole box of arcs that are longer or shorter by up to `reach`, not for
 * samples in it. Let `T` be the direction in which the line leaves a support, `A` the direction of
 * the arc there, `n` the normal and `R` the radius. For the horizontal distance `w`, the rise `H`,
 * the length `S` and the half opening `h` the line leaves at the slope `sinh(m - h)`, with
 * `tanh(m) = H / S`, `sinh(h) / h = F / w` and `F² = S² - H²`.
 *
 * - An arc along `T` spends what the line loses and leaves the curve as it is. A further arc `ds`
 *   at the other end therefore turns `T` by at most `J |A - T| ds`, with that end's `A` and `T`.
 * - `J` is the greatest change of `T` with a move of one end at a constant length. With
 *   `L = coth(h) - 1 / h` its parts are `(S + H / L) / F²`, `1 / (w L)` and `1 / w`.
 * - A further arc at the same end raises `n · T` by the turn of the normal and by the curvature
 *   `2 h cos² / w` of the line, less `J |A - T|`.
 *
 * Where the rise over `reach` exceeds the residual and all that the other end can take away,
 * `n · T` changes its sign in the box at both ends, so an exact pair lies in it. An end without an
 * arc needs no lower sign, or stays without one where `n · T` cannot fall below zero.
 *
 * `false` means undecided, not that the places are off.
 *
 * @param hung The line between the two places, in its vertical plane.
 */
export function departuresWithin(
  hung: IHangingSpan, left: IDeparture, right: IDeparture, reach: number,
): boolean {
  const way: IAutoMovieVector3 = subtract(hung.end, hung.start);
  const chord: number = length(way);
  if (chord <= 0) return false;
  const wide: number = Math.sqrt(way.x * way.x + way.z * way.z);
  const slack: number = hung.length - chord;
  const sum: number = hung.length + chord;
  // The rounding of all places and lengths counts as a move of the ends.
  const placed: number = roundingBound(
    64, hung.length, hung.start.x, hung.start.y, hung.start.z, hung.end.x, hung.end.y, hung.end.z,
  );
  const toward: IAutoMovieVector3 = scale(way, 1 / chord);
  const first: ISide = readSide(left, hung.from, toward);
  const last: ISide = readSide(right, scale(hung.to, -1), scale(toward, -1));
  for (const a of left.arc ? [reach] : [0, reach])
    for (const b of right.arc ? [reach] : [0, reach]) if (holds(a, b)) return true;
  return false;

  /** Whether an exact pair lies within `a` and `b` of the two places. */
  function holds(a: number, b: number): boolean {
    const moved: number = a + b + placed;
    const least: number = wide - moved;
    const most: number = wide + moved;
    if (least <= 0) return false;
    // The slack changes by (1 - A · D) for each metre of an arc, with D along the chord.
    const swing: number = moved / (chord - moved);
    const near: number = first.turn + a / first.radius + swing;
    const far: number = last.turn + b / last.radius + swing;
    const spent: number = (a * near * near + b * far * far) / 2 + placed;
    if (slack <= spent) return false;
    // (F / w)² - 1 is the slack times the sum of length and chord, over w².
    const spare: number = (slack - spent) * (sum - 2 * moved);
    const low: number = spare / (most * most);
    const high: number = (slack + spent) * (sum + 2 * moved) / (least * least);
    // ln(sinh(h) / h) is at most h² / 6 and at most h, and sinh(h) / h at least 1 + h² / 6.
    const log: number = Math.max(low / (2 + low), logBinary64(1 + low) / 2);
    const closed: number = Math.max(Math.sqrt(6 * log), log);
    const open: number = Math.sqrt(6 * high / (1 + Math.sqrt(1 + high)));
    if (closed <= 0) return false;
    // coth(h) - 1 / h = h / (3 + h² / (5 + ...)) is at least h / (3 + h).
    const rate: number = closed / (3 + closed);
    const flat: number = least * least + spare;
    const inPlane: number = (hung.length + moved + (Math.abs(way.y) + moved) / rate) / flat;
    const across: number = 1 / (least * rate);
    const pull: number = Math.sqrt(inPlane * inPlane + across * across + 1 / (least * least));
    const bend: number = 2 * open / least;
    const loose: number = roundingBound(64, 1 + open + hung.length / Math.sqrt(flat)) / rate +
      pull * placed;
    // Each arc bends away from the line by its own turn and by what both ends do to the line.
    const apart: number = first.miss + loose + a * (1 / first.radius + bend);
    const parted: number = last.miss + loose + b * (1 / last.radius + bend);
    const room: number = 1 - (a + b) * pull;
    if (room <= 0) return false;
    const turned: number = pull * (a * apart + b * parted) / room;
    const missA: number = pull * (apart + turned);
    const missB: number = pull * (parted + turned);
    return keeps(first, a, missA, b * missB) && keeps(last, b, missB, a * missA);

    /**
     * @param own Greatest change of the arc, metres, or 0 for an end that stays without one.
     * @param lost What the end's own arc takes off the rise of `n · T`, for each metre.
     * @param taken What the other end can take off `n · T`.
     */
    function keeps(side: ISide, own: number, lost: number, taken: number): boolean {
      const error: number = loose + placed / side.radius;
      if (own <= 0) return side.gap >= taken + error;
      const shift: number = own * bend + turned + error;
      const spun: number = own / side.radius + shift;
      const lift: number = side.lift - spun - (Math.abs(side.gap) + spun);
      const level: number = side.level - shift;
      if (lift <= 0 || level <= 0) return false;
      const turn: number = (side.grip - spun) / side.radius;
      const rise: number = turn + 2 * closed / most * level * lift - lost -
        roundingBound(128, 1 / side.radius, bend, lost);
      const residual: number = side.arc ? Math.abs(side.gap) : Math.max(0, -side.gap);
      return rise * own > residual + taken + error;
    }
  }
}

/** One end of the line, on its support. */
interface IDeparture {
  readonly prepared: IPreparedHangingContact;

  /** The arc that the slack adds there, away from the held place. */
  readonly arc: ILineContact | undefined;
}

interface ISide {
  readonly arc: boolean;
  readonly radius: number;

  /** `n · T`, positive where the line clears the support. */
  readonly gap: number;

  /** Upward part of the normal. */
  readonly lift: number;

  /** Horizontal part of `T`. */
  readonly level: number;

  /** What `T` has along the turn of the arc, times the share of the arc that turns. */
  readonly grip: number;

  /** `|A - T|`. */
  readonly miss: number;

  /** `|A - D|`, with `D` along the chord. */
  readonly turn: number;
}

function readSide(
  { prepared: { body, normal }, arc }: IDeparture, leaves: IAutoMovieVector3, toward: IAutoMovieVector3,
): ISide {
  // The arc keeps plain numbers, so its body is not read again.
  const radius: number = arc?.radius ?? body.radius;
  const n: IAutoMovieVector3 = arc ? normalize(subtract(arc.at(1, 2 * radius), arc.to)) : normal;
  const along: IAutoMovieVector3 = arc
    ? arc.tangent(1)
    : normalize(addScaled(toward, n, -dot(toward, n)));
  const { axis } = body;
  const turning: IAutoMovieVector3 = axis ? addScaled(along, axis, -dot(along, axis)) : along;
  return {
    arc: arc !== undefined,
    radius,
    gap: dot(n, leaves),
    lift: n.y,
    level: Math.sqrt(leaves.x * leaves.x + leaves.z * leaves.z),
    grip: dot(turning, leaves),
    miss: distance(along, leaves),
    turn: distance(along, toward),
  };
}
