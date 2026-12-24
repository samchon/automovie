import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionGuideTrajectory,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsWaterSurface } from "@automovie/physics";

import type { IRoute } from "./IRoute";

/** Fit a least-squares water plane to the footprint in the heading frame. */
export function prepareHullSurface(
  samples: readonly IAutoMovieVector3[],
  surface: Context.IData<IAutoMovieMotionGuideTrajectory>["surface"],
): ((sample: IRoute.ISample, time: number) => IAutoMovieRigidTransform) | null {
  if (!surface) return ({ frame }) => frame;
  if (surface.type === "plane") {
    if (!Number.isFinite(surface.height)) return null;
    return ({ frame, yaw }) => ({
      position: { ...frame.position, y: surface.height },
      rotation: R.axisAngle({ x: 0, y: 1, z: 0 }, yaw * R.RAD2DEG),
    });
  }
  if (surface.type !== "surface" || surface.displacement.type === "imprint")
    return null;
  const { displacement } = surface;
  const result = displacement.type === "wake"
    ? AutoMoviePhysicsWaterSurface.prepareWake(displacement)
    : AutoMoviePhysicsWaterSurface.prepare(displacement);
  if (!result.success || samples.length < 3) return null;
  const water = "frame" in result.value ? result.value.frame : result.value.at;
  let cx = 0, cz = 0;
  for (const { x, z } of samples) {
    cx += x;
    cz += z;
  }
  cx /= samples.length;
  cz /= samples.length;
  let xx = 0, xz = 0, zz = 0;
  for (const { x, z } of samples) {
    xx += (x - cx) ** 2;
    xz += (x - cx) * (z - cz);
    zz += (z - cz) ** 2;
  }
  // Reject footprints narrower than one part per million, as in
  // Core groundFitPlane (0a6e0d243d). Invert the fixed covariance once.
  const determinant = xx * zz - xz * xz;
  if (!(determinant > 1e-12 * (xx + zz) ** 2)) return null;
  const weights = samples.map(({ x, z }) => ({
    x,
    z,
    a: ((x - cx) * zz - (z - cz) * xz) / determinant,
    b: ((z - cz) * xx - (x - cx) * xz) / determinant,
  }));
  const up = { x: 0, y: 1, z: 0 };
  const front = { x: 0, y: 0, z: 1 };
  return ({ frame, yaw }, time) => {
    const { x, z } = frame.position;
    const at = water(time);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    let h = 0, a = 0, b = 0;
    for (const point of weights) {
      const { height } = at(
        x + c * point.x + s * point.z,
        z - s * point.x + c * point.z,
      );
      h += height;
      a += point.a * height;
      b += point.b * height;
    }
    return {
      position: { x, y: h / samples.length - a * cx - b * cz, z },
      rotation: Q.multiply(
        R.axisAngle(up, yaw * R.RAD2DEG),
        R.aimPlane(front, up, { x: 0, y: b, z: 1 }, { x: -a, y: 1, z: -b }, 0),
      ),
    };
  };
}
