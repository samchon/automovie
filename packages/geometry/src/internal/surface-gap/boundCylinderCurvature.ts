import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { cross } from "../vectors/tuple3/cross";
import { dot } from "../vectors/tuple3/dot";
import { norm } from "../vectors/tuple3/norm";
import { scale } from "../vectors/tuple3/scale";
import { sub } from "../vectors/tuple3/sub";
import type { ISurfaceGapCurvature } from "./ISurfaceGapCurvature";
import type { ISurfaceGapShares } from "./ISurfaceGapShares";
import { SURFACE_CURVATURE_ROOM } from "./SURFACE_CURVATURE_ROOM";
import { clipShares } from "./clipShares";
import { leastOnWay } from "./leastOnWay";
import { spanBelow } from "./spanBelow";

const WHOLE: ISurfaceGapShares = { from: 0, to: 1 };

/** Search steps for the distance to a rim. The answer is a lower bound after each of them. */
const ROUNDS: number = 32;

/**
 * Tell which caps, round side and rims of a cylinder or a disc can be the nearest along a way.
 *
 * The height along the axis is linear in the share, and the distance from the axis is convex, with a quadratic for
 * its square. So the shares over a cap or beside the round side end at quotients and roots, and a way can
 * leave a cap over the rim at both ends. A centre beside the way changes either length by no more than it lies beside.
 *
 * At a place where the normal stands at an angle from the plane of the rim, the curvature along that rim is the
 * cosine `c` over `R + r c`, for the radius `R` of the disc and `r` around it. The angle turns by at most the way over
 * the distance from the rim, so that curvature changes by at most `1 / R` of it.
 *
 * @param from Centre at the begin, from the origin of the core.
 * @param to Centre at the end, from the same origin.
 * @param beside Metres by which the centre may lie beside the straight way.
 * @returns The features in no order, or `null` for another solid and where the centre can come to the core.
 */
export function boundCylinderCurvature(
  { count, disc, radius }: ISeparationCore,
  corners: Float64Array,
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
  beside: number,
): readonly ISurfaceGapCurvature[] | null {
  if (disc === null || count > 2) return null;
  const { axis, radius: wide } = disc;
  const start: Float64Array = corners.subarray(0, 3);
  const whole: AutoMovieVector3Tuple = count === 2 ? sub(corners.subarray(3, 6), start) : [0, 0, 0];
  const length: number = norm(whole);
  // An oblique solid has an uneven round side.
  if (norm(cross(axis, whole)) > SURFACE_CURVATURE_ROOM * length) return null;
  const half: number = length / 2;
  const middle: AutoMovieVector3Tuple = [start[0]! + whole[0] / 2, start[1]! + whole[1] / 2, start[2]! + whole[2] / 2];
  const [begin, end]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [sub(from, middle), sub(to, middle)];
  const [low, high]: [number, number] = [dot(axis, begin), dot(axis, end)];
  /** From the axis to the centre. */
  const [near, far]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [
    sub(begin, scale(axis, low)),
    sub(end, scale(axis, high)),
  ];
  const size: number = Math.max(norm(begin), norm(end)) + norm(middle) + half + wide;
  // The axis itself may lean by the same share.
  const room: number = beside + 2 * SURFACE_CURVATURE_ROOM * size;
  if (Math.max(Math.abs(low) - half, norm(near) - wide) <= room) return null;

  const [a, b]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [scale(near, 1 / size), scale(far, 1 / size)];
  const way: AutoMovieVector3Tuple = sub(b, a);
  /** Shares at which the centre can be over the cap, and at which it certainly is. */
  const over: ISurfaceGapShares | null = within((wide + room) / size, SURFACE_CURVATURE_ROOM);
  const surelyOver: ISurfaceGapShares | null = wide > room ? within((wide - room) / size, -SURFACE_CURVATURE_ROOM) : null;
  const round: number = radius > 0 ? (1 + 2 * Number.EPSILON) / radius : Infinity;
  const curvatures: ISurfaceGapCurvature[] = [];

  if (half > 0) {
    const between = (off: number): ISurfaceGapShares | null =>
      clipShares(clipShares(WHOLE, half + off - low, half + off - high), half + off + low, half + off + high);
    const possible: ISurfaceGapShares | null = between(room);
    if (possible) {
      if (leastOnWay(near, far, possible) - wide <= room) return null;
      curvatures.push({
        type: "side", ...possible, sure: between(-room), across: (1 + 4 * Number.EPSILON) / (wide + radius), along: 0,
        axis: { x: axis[0]!, y: axis[1]!, z: axis[2]! }, change: 0,
      });
    }
  }
  for (const side of [1, -1]) {
    const [first, last]: [number, number] = [side * low - half, side * high - half];
    const cap: ISurfaceGapShares | null = clipShares(over, first + room, last + room);
    if (cap) {
      if (Math.min(heightAt(cap.from), heightAt(cap.to)) <= room) return null;
      curvatures.push({
        type: "face", ...cap, sure: clipShares(surelyOver, first - room, last - room), across: 0, along: 0, axis: null, change: 0,
      });
    }
    // Both rims of a disc without a thickness are one.
    if (half === 0 && side < 0) continue;
    const beyond = (shares: ISurfaceGapShares, off: number): ISurfaceGapShares | null =>
      half === 0 ? shares : clipShares(shares, first + off, last + off);
    for (const outside of listBeside(surelyOver)) {
      const possible: ISurfaceGapShares | null = beyond(outside, room);
      if (!possible) continue;
      const least: number = leastFromRim(possible, heightAt);
      if (least <= room) return null;
      let sure: ISurfaceGapShares | null = null;
      for (const certain of listBeside(over)) {
        const shares: ISurfaceGapShares | null = beyond(certain, -room);
        if (shares === null || shares.from < possible.from || shares.to > possible.to) continue;
        if (sure === null || shares.to - shares.from > sure.to - sure.from) sure = shares;
      }
      // The cosine grows with the way out over the rim and falls with the height over it.
      const out: number = Math.max(0, awayAt(possible.from) - wide, awayAt(possible.to) - wide) + room;
      const [one, other]: [number, number] = [heightAt(possible.from), heightAt(possible.to)];
      const up: number = Math.sign(one) === Math.sign(other) ? Math.max(0, Math.min(Math.abs(one), Math.abs(other)) - room) : 0;
      const cosine: number = out / norm([out, up, 0]);
      curvatures.push({
        type: "rim", ...possible, sure, across: round,
        along: ((1 + 16 * Number.EPSILON) * cosine) / (wide + radius * cosine), axis: null,
        change: (1 + 16 * Number.EPSILON) / (wide * (least - room)),
      });
    }

    /** Metres from the plane of the cap. */
    function heightAt(share: number): number {
      return first + share * (last - first);
    }
  }
  return curvatures.length > 0 ? curvatures : null;

  /** The shares at which the centre is no farther from the axis than a length, all lengths over `size`. */
  function within(limit: number, error: number): ISurfaceGapShares | null {
    const shares: readonly [number, number] | null = spanBelow(dot(way, way), dot(a, way), dot(a, a) - limit * limit - error, 0, 1);
    return shares && { from: shares[0], to: shares[1] };
  }

  function awayAt(share: number): number {
    return size * norm([a[0] + share * way[0], a[1] + share * way[1], a[2] + share * way[2]]);
  }

  /**
   * Bound the distance from a rim between two shares from below.
   *
   * It is that from the flat disc within the rim, which is convex. So it lies above the tangents of two shares, and
   * where both meet is the next place to read.
   */
  function leastFromRim({ from: first, to: last }: ISurfaceGapShares, heightAt: (share: number) => number): number {
    const slope: number = heightAt(1) - heightAt(0);
    let [left, right]: [ITangent, ITangent] = [tangentAt(first), tangentAt(last)];
    let least: number = 0;
    for (let round: number = 0; round < ROUNDS; ++round) {
      if (left.value === 0 || right.value === 0) return 0;
      if (left.slope >= 0) return left.value;
      if (right.slope <= 0) return right.value;
      const share: number = Math.min(right.share, Math.max(left.share,
        (right.value - left.value + left.slope * left.share - right.slope * right.share) / (left.slope - right.slope)));
      least = Math.max(least, left.value + left.slope * (share - left.share));
      const next: ITangent = tangentAt(share);
      if (least >= (9 / 10) * next.value) break;
      if (next.slope < 0) left = next;
      else right = next;
    }
    return least;

    function tangentAt(share: number): ITangent {
      const away: number = awayAt(share);
      const [out, up]: [number, number] = [Math.max(0, away - wide), heightAt(share)];
      const value: number = norm([out, up, 0]);
      if (value === 0) return { share, value, slope: 0 };
      const outward: number = out === 0 ? 0 :
        size * (size / away) * (dot(a, way) + share * dot(way, way));
      return { share, value, slope: (out / value) * outward + (up / value) * slope };
    }
  }
}

/** The parts of the way beside one that is left out. */
function listBeside(shares: ISurfaceGapShares | null): readonly ISurfaceGapShares[] {
  if (shares === null) return [WHOLE];
  return [{ from: 0, to: shares.from }, { from: shares.to, to: 1 }].filter(({ from, to }) => from < to);
}

/** A convex length at one share and how fast it grows there. */
interface ITangent {
  readonly share: number;
  readonly value: number;
  readonly slope: number;
}
