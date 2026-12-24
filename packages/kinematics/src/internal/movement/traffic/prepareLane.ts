import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionSpacingDriven as Traffic,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRoute } from "../IRoute";
import { prepareRoute } from "../prepareRoute";
import { routeIndex } from "../routeIndex";
import { routePoint } from "../routePoint";
import { timedPoint } from "../timedPoint";
import type { ILaneCourse } from "./ILaneCourse";
import type { ILaneSample } from "./ILaneSample";

/** Read a lane by front station, independent of the route's clock. */
export function prepareLane(
  lane: Context.IData<Traffic.ILane>,
): ILaneCourse | null {
  const { trajectory, ...data } = lane;
  // A lane borrows only the geometry. Use a unit-speed clock for distance
  // legs so unused acceleration limits and stop durations do not bind it.
  const route: IRoute | null = prepareRoute(
    trajectory.kind === "timed"
      ? trajectory
      : {
          start: trajectory.start,
          cruise: 1,
          startSpeed: 1,
          endSpeed: 1,
          legs: trajectory.legs.map((leg) => ({ ...leg, pause: undefined })),
          transition: trajectory.transition,
        },
  );
  if (!route) return null;
  const legs: readonly IRoute.ILeg[] = route.legs;
  const starts: number[] = [];
  let length: number = 0;
  for (const leg of legs) {
    if (leg.reverse || !(leg.length + length > length)) return null;
    starts.push(length);
    length += leg.length;
  }
  if (!Number.isFinite(length)) return null;
  const face = M.prepareRotationBetween(V.create(0, 0, 1));
  function at(distance: number): ILaneSample {
    const i: number = routeIndex(starts, distance, (v) => v);
    const leg: IRoute.ILeg = legs[i]!;
    const d: number = M.clamp(distance - starts[i]!, 0, leg.length);
    const { profile, origin } = leg;
    let tangent: Vector;
    let curvature: Vector;
    let point: Vector;
    if (profile.type === "cubic") {
      const { distances, knots, linear, quadratic, cubic } = profile;
      const j: number = Math.min(
        knots.length - 2,
        routeIndex(distances, d, (v) => v),
      );
      const f: number = (d -
        distances[j]!) /
        (distances[j +
        1]! -
        distances[j]!);
      const u: number = knots[j]! * (1 - f) + knots[j + 1]! * f;
      point = timedPoint(origin, profile, u);
      const first: Vector = V.addScaled(
        V.addScaled(linear, quadratic, 2 * u),
        cubic,
        3 * u * u,
      );
      const second: Vector = V.addScaled(V.scale(quadratic, 2), cubic, 6 * u);
      tangent = V.normalize(first);
      // dT/ds is the normal component of the second derivative divided by |r'|².
      curvature =
        V.scale(V.addScaled(second, tangent, -V.dot(second, tangent)), 1 / V.dot(first, first));
    } else {
      point = routePoint(leg, d);
      const horizontal: number = Math.cos(leg.grade);
      const yaw: number = leg.yaw + leg.curvature * horizontal * d;
      tangent =
        V.create(horizontal * Math.sin(yaw), Math.sin(leg.grade), horizontal * Math.cos(yaw));
      curvature =
        V.scale(V.create(Math.cos(yaw), 0, -Math.sin(yaw)), leg.curvature * horizontal ** 2);
    }
    return { point, distance, tangent, curvature, rotation: face(tangent) };
  }
  // Only straight target spans admit this orthogonal lane-change projection.
  function nearest(point: Vector): ILaneSample {
    let best: ILaneSample = at(0);
    let error: number = V.distance(point, best.point);
    for (const [i, leg] of legs.entries()) {
      const start: ILaneSample = at(starts[i]!);
      const offset: number = V.dot(
        V.subtract(point, leg.origin),
        start.tangent,
      );
      const sample: ILaneSample = at(
        starts[i]! + M.clamp(offset, 0, leg.length),
      );
      const gap: number = V.distance(sample.point, point);
      if (gap < error) {
        error = gap;
        best = sample;
      }
    }
    return best;
  }
  return {
    ...data,
    path: {
      length,
      at,
      nearest,
      straight: legs.every(
        (leg) => leg.profile.type === "profile" && leg.curvature === 0,
      ),
    },
  };
}
