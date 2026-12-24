import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { poseCurve } from "../human-action/poseCurve";

/** A fixed wrist and a stationary elbow in the torso frame constrain the
 * torso to a sphere. Follow the shorter great circle with the same stopped
 * Hermite phase as the elbow. Its derivative is the tangent times angular rate.
 */
export function barArc(a: IKey, b: IKey) {
  const pivot = a.pivot;
  if (!pivot || !b.pivot || !a.stop || !b.stop || !V.equals(pivot, b.pivot))
    return undefined;
  const u: Vector = V.subtract(a.position, pivot);
  const v: Vector = V.subtract(b.position, pivot);
  const radius: number = V.length(u);
  // Subtracting the world pivot loses precision at the scale of the
  // coordinates. Only allow roundoff in the two recovered radii.
  const scale: number = V.length(a.position) +
    V.length(b.position) +
    2 * V.length(pivot);
  if (
    !Number.isFinite(scale) ||
    Math.abs(radius - V.length(v)) > Number.EPSILON * scale
  )
    return undefined;
  const normal: Vector = V.cross(u, v);
  const sine: number = V.length(normal);
  if (!(sine > 0 && Number.isFinite(sine))) return undefined;
  const angle: number = Math.atan2(sine, V.dot(u, v));
  const tangent: Vector = V.cross(V.normalize(normal), u);
  const turn = poseCurve([
    { second: a.second, value: 0 },
    { second: b.second, value: angle },
  ]);
  // The derivative of the unit circle has length one, so the angular
  // speed bound in radians per second scales by the forearm radius.
  if (!Number.isFinite(turn.speed * radius)) return undefined;
  return (second: number) => {
    const { value, rate } = turn.at(second, false);
    const cos: number = Math.cos(value), sin: number = Math.sin(value);
    return {
      position: V.addScaled(V.addScaled(pivot, u, cos), tangent, sin),
      velocity: V.addScaled(V.scale(u, -sin * rate), tangent, cos * rate),
    };
  };
}

interface IKey {
  readonly second: number;
  readonly stop: boolean;
  readonly position: Vector;
  readonly pivot?: Vector;
}
