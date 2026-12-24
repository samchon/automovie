import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IRoute } from "./IRoute";
import { routeIndex } from "./routeIndex";
import { routePoint } from "./routePoint";
import { timedPoint } from "./timedPoint";

export function sampleRoute(
  route: IRoute,
  time: number,
  bank = false,
): IRoute.ISample {
  const index: number = routeIndex(route.legs, time, (row) => row.start);
  const leg: IRoute.ILeg = route.legs[index]!;
  const { start, end, length, profile } = leg;
  const t: number = Math.max(start, Math.min(end, time));
  const dt: number = t - start;
  let distance: number;
  let speed: number;
  let acceleration: number = 0;
  let yawRate: number;
  let yaw: number;
  let pitch: number;
  let position: IAutoMovieVector3;
  if (profile.type === "cubic") {
    const u: number = dt / (end - start);
    const { knots, distances, linear, quadratic, cubic } = profile;
    const j: number = Math.min(
      knots.length - 2,
      routeIndex(knots, u, (v) => v),
    );
    const f: number = (u - knots[j]!) / (knots[j + 1]! - knots[j]!);
    distance = distances[j]! * (1 - f) + distances[j + 1]! * f;
    position = timedPoint(leg.origin, profile, u);
    const tangent = V.addScaled(
      V.addScaled(linear, quadratic, 2 * u),
      cubic,
      3 * u * u,
    );
    const angle: number = Math.atan2(tangent.x, tangent.z) - leg.yaw;
    yaw = leg.yaw + Math.atan2(Math.sin(angle), Math.cos(angle));
    pitch = -Math.atan2(tangent.y, Math.hypot(tangent.x, tangent.z));
    speed = V.length(tangent) / (end - start);
    const second = V.addScaled(V.scale(quadratic, 2), cubic, 6 * u);
    const horizontal: number = Math.hypot(tangent.x, tangent.z);
    yawRate = ((tangent.z /
      horizontal) * second.x -
      (tangent.x /
      horizontal) * second.z) /
      horizontal / (end - start);
    acceleration =
      V.dot(V.normalize(tangent), second) / (end -
      start) / (end -
      start);
  } else {
    const { initial, final, peak, ramp, brake } = profile;
    const left: number = end - t;
    if (t === end) {
      speed = final;
      distance = length;
    } else if (dt < ramp) {
      acceleration = (peak - initial) / ramp;
      speed = initial + (peak - initial) * (dt / ramp);
      distance = (initial + speed) / 2 * dt;
    } else if (left < brake) {
      acceleration = (final - peak) / brake;
      speed = final + (peak - final) * (left / brake);
      distance = length - (final + speed) / 2 * left;
    } else {
      speed = peak;
      distance = peak * dt - (peak - initial) / 2 * ramp;
    }
    position = routePoint(leg, distance);
    yaw = leg.yaw + leg.curvature * distance * Math.cos(leg.grade);
    yawRate = leg.curvature * speed * Math.cos(leg.grade);
    pitch = leg.reverse ? leg.grade : -leg.grade;
  }
  const heading = R.axisAngle({ x: 0, y: 1, z: 0 }, yaw * R.RAD2DEG);
  let rotation = pitch === 0
    ? heading
    : Q.multiply(heading, R.axisAngle({ x: 1, y: 0, z: 0 }, pitch * R.RAD2DEG));
  if (bank && yawRate) {
    const ratio = speed * yawRate / Math.cos(pitch) / Gravity.STANDARD;
    rotation = Q.multiply(rotation, R.axisAngle({ x: 0, y: 0, z: leg.reverse ? 1 : -1 },
      Math.atan(ratio) * R.RAD2DEG));
  }
  return {
    index,
    distance,
    yaw,
    frame: { position, rotation },
    speed: time === t ? speed : 0,
    acceleration: time === t ? acceleration : 0,
    yawRate: time === t ? yawRate : 0,
  };
}
