import {
  type AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";

import { FOOT_BEARING } from "./FOOT_BEARING";

// Cheetah-Software c71c5a138d3e common/src/Controllers/FootSwingTrajectory.cpp:17-36,
// common/include/Math/Interpolation.h:25-49 and common/test/test_footswing.cpp:8-69.
// The stance law uses the two vertical quintics and one horizontal span of
// unicycle-footstep-planner dbfb496c76fc src/FeetMinimumJerkGenerator.cpp:40-62,
// 137-163,201-220. Its tests/InterpolationTest.cpp:51 selects cubics only.
// Use the continuous apex time and measure lift above the higher end.
export function supportSwing(
  from: Frame, to: Frame, start: number, end: number, lift: number, rest?: Sampling.IMinimumJerk,
  pass?: Vector,
) {
  const span: number = end - start;
  const delta: Vector = V.subtract(to.position, from.position);
  const higher: number = rest ? Math.max(from.position.y, to.position.y) : from.position.y;
  const apex: number = higher + lift;
  const rise: number = rest ? apex - from.position.y : lift;
  const peak: number = rest ? 2 * rest.rate(0.5) : 3;
  const turn = Q.prepareSlerp(from.rotation, to.rotation);
  // Invert 3u² - 2u³ at the bearing height. Transfer each half of a
  // passing step only while the sole is clear of its supporting plane.
  const wait = pass && lift > FOOT_BEARING
    ? 0.5 - Math.sin(Math.asin(1 - 2 * FOOT_BEARING / lift) / 3) : 0;
  const out = pass && V.subtract(pass, from.position);
  const back = pass && V.subtract(to.position, pass);
  if (out && back && !(3 * Math.max(V.length(out), V.length(back)) / ((1 - wait) * span) <= Number.MAX_VALUE))
    return undefined;
  if (!(start < start + span / 2 && start + span / 2 < end && span <= Number.MAX_VALUE &&
      lift >= 0 && apex <= Number.MAX_VALUE &&
      (!rest || apex > higher) &&
      Math.hypot(delta.x, delta.z, rise, apex - to.position.y) * peak / span <= Number.MAX_VALUE))
    return undefined;
  return function at(second: number) {
    const u: number = Math.min(1, Math.max(0, (second - start) / span));
    const phase: number = rest ? rest.share(u) : Unit.smoothstep(u);
    const position: Vector = V.addScaled(from.position, delta, phase);
    const v: number = u < 0.5 ? 2 * u : 2 * u - 1;
    const height: number = u < 0.5 ? rise : to.position.y - apex;
    position.y = (u < 0.5 ? from.position.y : apex) + (rest ? rest.share(v) : Unit.smoothstep(v)) * height;
    const velocity: Vector = V.scale(delta, (rest ? rest.rate(u) : 6 * u * (1 - u)) / span);
    if (pass && out && back) {
      const leg = u < 0.5 ? out : back;
      const origin = u < 0.5 ? from.position : pass;
      const w = Math.max(0, Math.min(1, (u < 0.5 ? v - wait : v) / (1 - wait)));
      const share = Unit.smoothstep(w);
      const rate = 12 * w * (1 - w) / ((1 - wait) * span);
      position.x = origin.x + share * leg.x;
      position.z = origin.z + share * leg.z;
      velocity.x = rate * leg.x;
      velocity.z = rate * leg.z;
    }
    velocity.y = rest ? height * (2 * rest.rate(v)) / span : height * 12 * v * (1 - v) / span;
    return { frame: u === 0 ? from : u === 1 ? to : { position, rotation: turn(phase) }, velocity };
  };
}
