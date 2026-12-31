import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFrameRates } from "../least-work/IFrameRates";
import { multiplyVariation } from "../least-work/multiplyVariation";
import { unitVariation } from "../least-work/unitVariation";
import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";

/**
 * Bound the third rate of the slip of a round side over a plane, or of a ball over a ball.
 *
 * Seen from the lower side, the hub lies on the axle and the round side turns with the axle and
 * about it. The touch lies below the lowest point of the surface, by its radius along the normal and
 * by the radius of its disc along the part of the normal across the disc. So the slip is the rate of
 * that point and the whole turn across the rest of the arm, both along the plane of touch. The normal
 * is that of the plane, and between two balls it is the direction from one centre to the other.
 *
 * The turn about the axle counts by its own speed. It moves neither the hub nor a disc square to
 * the axle, so a wheel that rolls evenly on a plane has a bound of 0. A round side without an axle
 * is its own axle, with no turn about it.
 *
 * One point of several stays the lowest one while the turn cannot bring another one down to it.
 *
 * @returns Metres per second to the fourth in world axes, `Infinity` where only a shorter part can
 *   have a bound, and `null` where no part has one that begins at the same second.
 */
export function boundRollingBend(
  { flat, hub, round, spin, off, tilt, coaxial, surface, lowest, beneath, at, seconds, time }: IProps,
): number | null {
  const axle: Float64Array = multiplyVariation(flat.turn, hub.turn);
  const whole: Float64Array = multiplyVariation(flat.turn, round.turn);
  const isStill = (turn: Float64Array): boolean =>
    turn.every((rate, order) => order === 0 || rate === 0);
  const rests: boolean = isStill(whole);
  /** Seconds from the begin over which the touch surely does not jump. */
  let steady: number = Infinity;
  if (!rests && !(coaxial && isStill(axle))) {
    const size: number = Math.max(...surface.points.map(AutoMovieGeometryVector3.length));
    for (const point of surface.points) {
      const apart: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(point, lowest);
      const length: number = AutoMovieGeometryVector3.length(apart);
      if (length === 0) continue;
      steady = Math.min(
        steady,
        lastsFor(AutoMovieGeometryQuaternion.rotateVector(at.rotation, apart).y - TIE * size, whole[1]! * length),
      );
    }
  }

  let rim: Float64Array = Float64Array.of(1, 0, 0, 0, 0);
  if (surface.disc && !rests) {
    const axis: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(at.rotation, surface.disc.axis);
    const sides: Float64Array = axle.map((rate, order) =>
      order === 0 ? 1 : rate + tilt * whole[order]!);
    // What is left of the normal without its part along the axis of the disc.
    const across: Float64Array = multiplyVariation(sides, sides);
    if (!isStill(across)) {
      const lean: number = Math.sqrt(axis.x * axis.x + axis.z * axis.z);
      steady = Math.min(steady, lastsFor(lean, across[1]!));
      if (seconds < steady) rim = unitVariation(across, lean - seconds * across[1]!);
    }
  }

  const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.add(at.position, AutoMovieGeometryQuaternion.rotateVector(at.rotation, lowest));
  const travel: Float64Array = flat.place.map((rate, order) => rate + hub.place[order]!);
  travel[0] = AutoMovieGeometryVector3.length(middle) + off + seconds * travel[1]!;
  // The rates of the lowest point. Its length counts in `travel` alone.
  const away: Float64Array = multiplyVariation(flat.turn, travel)
    .map((rate, order) => rate + off * whole[order]!);

  let normal: Float64Array = Float64Array.of(1, 0, 0, 0, 0);
  if (beneath && away.some((rate, order) => order > 0 && rate !== 0)) {
    const between: number = AutoMovieGeometryVector3.distance(middle, beneath);
    steady = Math.min(steady, lastsFor(between, away[1]!));
    if (seconds < steady) normal = unitVariation(away, between - seconds * away[1]!);
  }
  if (seconds >= steady) return steady > time ? Infinity : null;

  const arm: Float64Array = normal.map((rate, order) =>
    surface.radius * rate + (surface.disc?.radius ?? 0) * rim[order]!);
  const turns: Float64Array = multiplyVariation(rateOf(axle), axle);
  const about: Float64Array = multiplyVariation(spin, axle);
  const crossed: Float64Array = multiplyVariation(
    turns.map((rate, order) => rate + about[order]!),
    arm,
  );
  // The fourth rate of the slip is not asked.
  const passing: Float64Array = Float64Array.from([0, 1, 2, 3], (order) =>
    away[order + 1]! + crossed[order]!);
  // Only the part square to the normal passes. Leaving out the other one takes the normal twice.
  const along: Float64Array = multiplyVariation(
    multiplyVariation(normal, normal),
    Float64Array.of(...passing, 0),
  );
  return multiplyVariation(flat.turn, along)[3]!;
}

/** Seconds for which a length stays above 0 while it shrinks no faster than a rate. */
function lastsFor(length: number, rate: number): number {
  return length > 0 ? length / rate : 0;
}

/** Share of the size of a surface within which `touchSurface` counts several points as equally low. */
const TIE: number = 1e-12;

/** The rates one order higher. What lies above the fourth is not known and never asked. */
function rateOf(rates: Float64Array): Float64Array {
  return Float64Array.of(rates[1]!, rates[2]!, rates[3]!, rates[4]!, 0);
}

interface IProps {
  /** The lower side, with the place of its origin. */
  readonly flat: IFrameRates;

  /** The frame that carries the axle, with the place of the point of the axle beside the lowest point of the surface. */
  readonly hub: IFrameRates;

  /** The round side itself. Only its turn counts. */
  readonly round: IFrameRates;

  /** Speed of the turn about the axle and its first to fourth rate, radians. */
  readonly spin: Float64Array;

  /** Metres from the axle to the lowest point of the surface. */
  readonly off: number;

  /** Length by which the unit axis of the disc leaves the direction of the axle. */
  readonly tilt: number;

  /** Whether all points of the surface lie on the axle. */
  readonly coaxial: boolean;

  /** The round surface seen from the point about which it turns. */
  readonly surface: Pick<ISurfacePoints, "points" | "disc" | "radius">;

  /** The one of its points that is lowest at the begin. */
  readonly lowest: IAutoMovieVector3;

  /** The centre of a lower ball in the axes of its frame, or `null` for a plane. */
  readonly beneath: IAutoMovieVector3 | null;

  /** The round side seen from the lower one at the begin. */
  readonly at: IAutoMovieRigidTransform;

  /** Length of the part. */
  readonly seconds: number;

  /** Length below which no part is divided. */
  readonly time: number;
}
