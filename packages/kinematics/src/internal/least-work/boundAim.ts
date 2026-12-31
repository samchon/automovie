import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieFrameAimed,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { RateBound } from "../mass-movement/RateBound";
import type { IFrameRates } from "./IFrameRates";
import { SETTLED } from "./SETTLED";
import { axesVariation } from "./axesVariation";
import { multiplyVariation } from "./multiplyVariation";
import { unitVariation } from "./unitVariation";

/**
 * Bound the rates of a frame that is turned so that one of its axes meets another frame.
 *
 * The direction between both origins is brought to unit length. With an upright axis this direction and the
 * height square to it are the axes of the frame, whatever the attitude was before. Without one the least
 * turn from the axis to the direction comes before that attitude. It has the four numbers
 * `(axis x way, 1 + axis . way)`, whose length is that of `axis + way`.
 *
 * @param from Bounds of the frame that is turned.
 * @param toward Bounds of the one that is met.
 * @param begin Where both are at the begin of the part.
 * @param seconds Length of the part.
 * @returns `null` where the rule is not settled at the begin, and `shorter` where it may not stay so.
 */
export function boundAim(
  { axis, upright }: Pick<AutoMovieResolvedNumbers<IAutoMovieFrameAimed>, "axis" | "upright">,
  from: IFrameRates,
  toward: IFrameRates,
  begin: { readonly from: IAutoMovieRigidTransform; readonly toward: IAutoMovieRigidTransform },
  seconds: number,
): RateBound {
  const { add, addScaled, dot, length, scale, subtract } = AutoMovieGeometryVector3;
  const apart: IAutoMovieVector3 = subtract(begin.toward.position, begin.from.position);
  const distance: number = length(apart);
  if (distance === 0) return null;
  const between: Float64Array = from.place.map(
    (rate: number, order: number): number => rate + toward.place[order]!,
  );
  const nearest: number = distance - seconds * between[1]!;
  if (nearest <= 0) return "shorter";
  const way: Float64Array = unitVariation(between, nearest);
  const goal: IAutoMovieVector3 = scale(apart, 1 / distance);

  if (upright === undefined) {
    const ahead: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(begin.from.rotation, axis);
    const middle: number = length(add(ahead, goal));
    if (middle <= SETTLED) return null;
    const least: number = middle - seconds * (from.turn[1]! + way[1]!);
    if (least <= SETTLED) return "shorter";
    const numbers: Float64Array = unitVariation(multiplyVariation(from.turn, way), least);
    // An attitude takes these numbers twice.
    return {
      place: from.place,
      turn: multiplyVariation(multiplyVariation(numbers, numbers), from.turn),
    };
  }
  const beside: IAutoMovieVector3 = addScaled(upright.axis, axis, -dot(upright.axis, axis));
  const height: number = length(addScaled(upright.toward, goal, -dot(upright.toward, goal)));
  if (length(beside) <= SETTLED || height <= SETTLED) return null;
  // The height is the upright direction less its part along the way.
  const reach: number = length(upright.toward);
  const raised: Float64Array = multiplyVariation(way, way).map((rate: number): number => reach * rate);
  const least: number = height - seconds * raised[1]!;
  return least <= SETTLED
    ? "shorter"
    : { place: from.place, turn: axesVariation(way, unitVariation(raised, least)) };
}
