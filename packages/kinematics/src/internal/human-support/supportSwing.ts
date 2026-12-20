import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";

// Cheetah-Software c71c5a138d3e common/src/Controllers/FootSwingTrajectory.cpp:17-36,
// common/include/Math/Interpolation.h:25-49 and common/test/test_footswing.cpp:8-69.
// Use world Y for height. The two cubics meet with zero vertical speed.
export function supportSwing(from: Frame, to: Frame, start: number, end: number, lift: number) {
  const span: number = end - start;
  const delta: Vector = V.subtract(to.position, from.position);
  const apex: number = from.position.y + lift;
  const turn = Q.prepareSlerp(from.rotation, to.rotation);
  if (!(start < start + span / 2 && start + span / 2 < end && span <= Number.MAX_VALUE &&
      lift >= 0 && apex <= Number.MAX_VALUE &&
      Math.hypot(delta.x, delta.z, lift, apex - to.position.y) * 3 / span <= Number.MAX_VALUE))
    return undefined;
  return function at(second: number) {
    const u: number = Math.min(1, Math.max(0, (second - start) / span));
    const phase: number = Unit.smoothstep(u);
    const position: Vector = V.addScaled(from.position, delta, phase);
    const v: number = u < 0.5 ? 2 * u : 2 * u - 1;
    const height: number = u < 0.5 ? lift : to.position.y - apex;
    position.y = (u < 0.5 ? from.position.y : apex) + Unit.smoothstep(v) * height;
    const velocity: Vector = V.scale(delta, 6 * u * (1 - u) / span);
    velocity.y = height * 12 * v * (1 - v) / span;
    return { frame: u === 0 ? from : u === 1 ? to : { position, rotation: turn(phase) }, velocity };
  };
}
