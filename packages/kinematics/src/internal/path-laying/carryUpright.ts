import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Bounds } from "../path-playing/Bounds";
import { chainBounds } from "../path-playing/chainBounds";
import { multiplyBounds } from "../path-playing/multiplyBounds";
import type { IHeading } from "./IHeading";
import { UNIT_CIRCLE } from "./UNIT_CIRCLE";
import { boundPolynomial } from "./boundPolynomial";
import { boundUnit } from "./boundUnit";

/** Least squared length of `1 + a · b` and `a × b` together, for directions up to 90 degrees apart, less rounding. */
const LEAST_SQUARE = 1.99;

/**
 * Carry an upright axis along a stretch on which a way runs nearly along one direction.
 *
 * At each place the axis is turned by the least turn from the first direction of the stretch to the
 * one there. Where the way stays within the angle `c` of that first direction, this axis turns about
 * the way by at most `1 - cos(c)` of each turn that the way makes around that direction. What is left
 * between the carried axis and the one that the way asks for behind the stretch is spread over it,
 * with no turn at either end.
 *
 * @param first Where the way goes at `from`.
 * @param last Where it goes at `to`.
 * @param from Parameter at which the axis is known.
 * @param to Parameter of the other end, which may lie before it.
 * @param start The axis at `from`.
 * @param goal The axis at `to`, or `null` when nothing is asked there.
 */
export function carryUpright(
  first: IAutoMovieVector3,
  last: IAutoMovieVector3,
  from: number,
  to: number,
  start: IAutoMovieVector3,
  goal: IAutoMovieVector3 | null,
): ICarried {
  const V = AutoMovieGeometryVector3;
  const carry = (ahead: IAutoMovieVector3): IAutoMovieVector3 => {
    const turned: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryMath.rotationBetween(first, ahead),
      start,
    );
    return V.normalize(V.addScaled(turned, ahead, -V.dot(turned, ahead)));
  };
  const arrived: IAutoMovieVector3 = carry(last);
  /** The turn about the way that is left at the end, radians. */
  const left: number = goal === null
    ? 0
    : AutoMovieGeometryMath.atan2(
        V.dot(V.cross(arrived, goal), last),
        V.dot(arrived, goal),
      );
  const shareAt = (at: number): number => (at - from) / (to - from);
  return {
    read: ({ ahead, change }, at) => {
      const carried: IAutoMovieVector3 = carry(ahead);
      // The turning speed of the least turn from the first direction to one that changes.
      const across: IAutoMovieVector3 = V.cross(first, ahead);
      const turning: IAutoMovieVector3 = V.addScaled(
        V.cross(first, change),
        V.subtract(
          V.scale(first, V.dot(first, V.cross(ahead, change))),
          V.scale(across, V.dot(first, change)),
        ),
        1 / (1 + V.dot(first, ahead)),
      );
      const carriedChange: IAutoMovieVector3 = V.cross(turning, carried);
      if (left === 0) return { upright: carried, change: carriedChange };
      const share: number = shareAt(at);
      const angle: number = left * share * share * (3 - 2 * share);
      const pace: number = (6 * left * share * (1 - share)) / (to - from);
      const [cos, sin]: readonly [number, number] = [
        AutoMovieGeometryMath.cos(angle),
        AutoMovieGeometryMath.sin(angle),
      ];
      const beside: IAutoMovieVector3 = V.cross(ahead, carried);
      const besideChange: IAutoMovieVector3 = V.add(
        V.cross(change, carried),
        V.cross(ahead, carriedChange),
      );
      const turned = (one: IAutoMovieVector3, other: IAutoMovieVector3): IAutoMovieVector3 =>
        V.add(V.scale(one, cos), V.scale(other, sin));
      return {
        upright: turned(carried, beside),
        change: V.add(
          turned(carriedChange, besideChange),
          V.scale(turned(beside, V.scale(carried, -1)), pace),
        ),
      };
    },
    bounds: (ahead, low, high) => {
      const [, a1, a2, a3, a4]: Bounds = ahead;
      // The four numbers of the least turn before they get the length 1, and their squared length.
      const turn: Bounds = boundUnit(
        [2, a1, a2, a3, a4],
        [4, 2 * a1, 2 * a2, 2 * a3, 2 * a4],
        LEAST_SQUARE,
      );
      const carried: Bounds = multiplyBounds(turn, turn);
      if (left === 0) return carried;
      const about: Bounds = chainBounds(
        UNIT_CIRCLE,
        boundPolynomial([0, 0, 3 * left, -2 * left], shareAt(low), shareAt(high)).sizes,
      );
      const along: Bounds = multiplyBounds(about, carried);
      const aside: Bounds = multiplyBounds(about, multiplyBounds(ahead, carried));
      return [1, along[1] + aside[1], along[2] + aside[2], along[3] + aside[3], along[4] + aside[4]];
    },
  };
}

/** An upright axis along one stretch. */
interface ICarried {
  /** The unit axis across the way at a parameter, and its change. */
  readonly read: (
    heading: IHeading,
    at: number,
  ) => { readonly upright: IAutoMovieVector3; readonly change: IAutoMovieVector3 };

  /** Greatest sizes of the axis and of its derivatives over the share of an interval, from those of the direction. */
  readonly bounds: (ahead: Bounds, low: number, high: number) => Bounds;
}
