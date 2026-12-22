import {
  type AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";

import { FOOT_BEARING } from "./FOOT_BEARING";

function invertBearingFraction(
  ratio: number,
  rest?: Sampling.IMinimumJerk,
): number {
  if (ratio > 0 && ratio < 1) {
    if (rest) {
      let lo: number = 0;
      let hi: number = 1;
      for (let k: number = 0; k < 54; ++k) {
        const mid: number = 0.5 * (lo + hi);
        if (rest.share(mid) < ratio) lo = mid;
        else hi = mid;
      }
      return hi;
    }
    let wait: number = 0.5 - Math.sin(Math.asin(1 - 2 * ratio) / 3);
    if (Unit.smoothstep(wait) < ratio) {
      let lo: number = wait;
      let hi: number = Math.min(1, wait + 1e-12);
      while (hi < 1 && Unit.smoothstep(hi) < ratio) hi = Math.min(1, hi * 2);
      for (let k: number = 0; k < 54; ++k) {
        const mid: number = 0.5 * (lo + hi);
        if (Unit.smoothstep(mid) < ratio) lo = mid;
        else hi = mid;
      }
      wait = hi;
    }
    return wait;
  }
  return 0;
}

// Cheetah-Software c71c5a138d3e common/src/Controllers/FootSwingTrajectory.cpp:17-36,
// common/include/Math/Interpolation.h:25-49 and common/test/test_footswing.cpp:8-69.
// The stance law uses the two vertical quintics and one horizontal span of
// unicycle-footstep-planner dbfb496c76fc src/FeetMinimumJerkGenerator.cpp:40-62,
// 137-163,201-220. Its tests/InterpolationTest.cpp:51 selects cubics only.
// Use the continuous apex time and measure lift above the higher end.
export function supportSwing(
  from: Frame, to: Frame, start: number, end: number, lift: number, rest?: Sampling.IMinimumJerk,
  pass?: { before: Vector; apex: Vector; after: Vector },
  clearFloor = false,
) {
  const span: number = end - start;
  const delta: Vector = V.subtract(to.position, from.position);
  const higher: number = rest ? Math.max(from.position.y, to.position.y) : from.position.y;
  const apex: number = higher + lift;
  const rise: number = rest ? apex - from.position.y : lift;
  const drop: number = apex - to.position.y;
  const peak: number = rest ? 2 * rest.rate(0.5) : 3;
  const turn = Q.prepareSlerp(from.rotation, to.rotation);
  // Invert the active vertical law separately for takeoff rise and landing drop
  // so horizontal translation and sole rotation stay strictly outside the
  // FOOT_BEARING band for both cubic and quintic minimum-jerk trajectories.
  const waitStart: number = (pass || clearFloor) && rise > FOOT_BEARING
    ? invertBearingFraction(FOOT_BEARING / rise, rest) : 0;
  const waitEnd: number = (pass || clearFloor) && drop > FOOT_BEARING
    ? invertBearingFraction(FOOT_BEARING / drop, rest) : 0;
  const transferStart: number = clearFloor && !pass ? waitStart / 2 : 0;
  const transfer: number = clearFloor && !pass ? 1 - (waitStart + waitEnd) / 2 : 1;
  const out = pass && [V.subtract(pass.before, from.position), V.subtract(pass.apex, pass.before)] as const;
  const back = pass && [V.subtract(pass.after, pass.apex), V.subtract(to.position, pass.after)] as const;
  if (out && back) {
    const passClear: number = Math.min(1 - waitStart, 1 - waitEnd);
    if (passClear <= 0) return undefined;
    const maxPassLen: number = Math.max(
      lift,
      V.length(out[0]),
      V.length(out[1]),
      V.length(back[0]),
      V.length(back[1]),
    );
    const passPeakSpeed: number = (6 * maxPassLen) / (passClear * span);
    // Detect own-arithmetic overflow of the passing swing peak speed.
    if (passPeakSpeed === Infinity) return undefined;
  }
  if (
    start >= start + span / 2 ||
    start + span / 2 >= end ||
    lift < 0 ||
    transfer <= 0 ||
    (rest !== undefined && apex <= higher)
  )
    return undefined;
  const swingPeakSpeed: number =
    (Math.hypot(delta.x, delta.z, rise, drop) * peak) / (span * transfer);
  // Detect own-arithmetic overflow of the computed apex or swing peak speed.
  if (Math.abs(apex) === Infinity || swingPeakSpeed === Infinity)
    return undefined;
  return function at(second: number): {
    frame: Frame;
    velocity: Vector;
    phase: number;
  } {
    const u: number = Math.min(1, Math.max(0, (second - start) / span));
    // Each vertical half-swing has duration span / 2. Restrict the horizontal
    // transfer and rotation to [waitStart / 2, 1 - waitEnd / 2] where the sole
    // is strictly above FOOT_BEARING at both takeoff and landing.
    const w: number = transfer === 1 ? u : Math.max(0, Math.min(1, (u - transferStart) / transfer));
    const phase: number = rest ? rest.share(w) : Unit.smoothstep(w);
    const position: Vector = V.addScaled(from.position, delta, phase);
    const v: number = u < 0.5 ? 2 * u : 2 * u - 1;
    const height: number = u < 0.5 ? rise : to.position.y - apex;
    position.y = (u < 0.5 ? from.position.y : apex) + (rest ? rest.share(v) : Unit.smoothstep(v)) * height;
    const velocity: Vector = V.scale(delta, (rest ? rest.rate(w) : 6 * w * (1 - w)) / (span * transfer));
    velocity.y = rest ? height * (2 * rest.rate(v)) / span : height * 12 * v * (1 - v) / span;
    if (pass && out && back) {
      const firstHalf: boolean = u < 0.5;
      const [a, b] = firstHalf ? out : back;
      const origin = firstHalf ? from.position : pass.apex;
      const halfWait: number = firstHalf ? waitStart : waitEnd;
      const pw: number = Math.max(0, Math.min(1, (firstHalf ? v - halfWait : v) / (1 - halfWait)));
      const share = Unit.smoothstep(pw);
      const rate = 12 * pw * (1 - pw) / ((1 - halfWait) * span);
      // Quadratic Bezier in edge form, differentiated on the same clock.
      for (const axis of ["x", "z"] as const) {
        position[axis] = origin[axis] + share * ((2 - share) * a[axis] + share * b[axis]);
        velocity[axis] = 2 * rate * ((1 - share) * a[axis] + share * b[axis]);
      }
      // Clear the bearing band vertically first. Lift the trailing foot
      // further as it advances, using the same quadratic parameter as
      // the forward component, to avoid flexing a stationary ankle.
      if (waitStart > 0 && firstHalf) {
        if (v < waitStart) {
          const r = v / waitStart;
          position.y = from.position.y + FOOT_BEARING * Unit.smoothstep(r);
          velocity.y = FOOT_BEARING * 12 * r * (1 - r) / (span * waitStart);
        } else {
          position.y = from.position.y + FOOT_BEARING + (rise - FOOT_BEARING) * share * share;
          velocity.y = 2 * (rise - FOOT_BEARING) * share * rate;
        }
      }
    }
    return {
      frame: u === 0 ? from : u === 1 ? to : { position, rotation: turn(phase) },
      velocity,
      phase,
    };
  };
}
