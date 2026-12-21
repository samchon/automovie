import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISpringInertialState } from "./ISpringInertialState";
import { prepareInertialDecay } from "./prepareInertialDecay";
import { relativeRotationVector } from "./relativeRotationVector";

/**
 * Evaluate exact critically damped spring-damper inertialization decay purely
 * from elapsed time `dt = t - t0` with zero frame-history state.
 *
 * Adapted from orangeduck/Spring-It-On@4d97b497a7 common.h:198-201,394-404 and
 * inertialization.c:5-23 (MIT), upgraded from float32 `fast_negexp` to exact
 * float64 `Math.exp` with analytical velocity and acceleration.
 */
export function decaySpringDamperExact(
  offset: number,
  velocity: number,
  halfLife: number,
  dt: number,
): ISpringInertialState {
  if (halfLife <= 0)
    throw new RangeError("Spring inertialization needs a positive halfLife");
  const elapsed: number = dt > 0 ? dt : 0;
  const y: number = (2 * Math.LN2) / halfLife;
  const j1: number = velocity + offset * y;
  const eydt: number = Math.exp(-y * elapsed);
  return {
    offset: eydt * (offset + j1 * elapsed),
    velocity: eydt * (velocity - j1 * y * elapsed),
    acceleration: eydt * (-y * velocity - j1 * y * (1 - y * elapsed)),
  };
}

/**
 * Evaluate Bollo's overshoot-free duration-clamped quintic inertialization
 * purely from elapsed time `dt = t - t0` with zero frame-history state.
 *
 * Adapted from InertializationForUnity@2ee028f663 InertiaAlgorithm.cs:45-77
 * (BSD-3-Clause) using the remaining-time factorization `s^4 (b + c s)`.
 */
export function evaluateOvershootFreeInertialValue(
  offset: number,
  velocity: number,
  duration: number,
  dt: number,
): ISpringInertialState {
  const { end, b, c } = prepareInertialDecay(offset, velocity, duration, false);
  if (end <= 0 || dt >= end) return { offset: 0, velocity: 0, acceleration: 0 };
  const s: number = end - (dt > 0 ? dt : 0);
  const s2: number = s * s;
  const s3: number = s2 * s;
  const s4: number = s2 * s2;
  return {
    offset: s4 * (b + c * s),
    velocity: -s3 * (4 * b + 5 * c * s),
    acceleration: s2 * (12 * b + 20 * c * s),
  };
}

/**
 * Prepare a stateless closed-form critically damped scalar offset decay.
 *
 * Adapted from orangeduck/Spring-It-On@4d97b497a7 common.h:394-404 and
 * inertialization.c:5-23 (MIT).
 */
export function prepareSpringInertialValue(
  offset: number,
  velocity: number,
  halfLife: number,
): (t: number) => number {
  if (halfLife <= 0)
    throw new RangeError("Spring inertialization needs a positive halfLife");
  if (offset === 0 && velocity === 0) return (): number => 0;
  const y: number = (2 * Math.LN2) / halfLife;
  const j1: number = velocity + offset * y;
  return (t: number): number => {
    const elapsed: number = t > 0 ? t : 0;
    return Math.exp(-y * elapsed) * (offset + j1 * elapsed);
  };
}

/**
 * Prepare a stateless closed-form critically damped vector offset decay.
 *
 * Adapted from orangeduck/Spring-It-On@4d97b497a7 common.h:394-404 (MIT).
 */
export function prepareSpringInertialVector(
  offset: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  halfLife: number,
): (t: number) => IAutoMovieVector3 {
  const alongX = prepareSpringInertialValue(offset.x, velocity.x, halfLife);
  const alongY = prepareSpringInertialValue(offset.y, velocity.y, halfLife);
  const alongZ = prepareSpringInertialValue(offset.z, velocity.z, halfLife);
  return (t: number): IAutoMovieVector3 => ({
    x: alongX(t),
    y: alongY(t),
    z: alongZ(t),
  });
}

/**
 * Prepare a stateless closed-form critically damped angular offset carry into a
 * live target rotation at a cut.
 *
 * Adapted from orangeduck/Spring-It-On@4d97b497a7 common.h:394-404 and
 * inertialization.c:5-23 (MIT), applying the decaying Lie-algebra rotation
 * vector via Taylor-guarded `AutoMovieGeometryQuaternion.fromAxisAngleVector`.
 */
export function prepareSpringInertialRotation(
  source: readonly [before: IAutoMovieQuaternion, cut: IAutoMovieQuaternion],
  target: readonly [cut: IAutoMovieQuaternion, after: IAutoMovieQuaternion],
  step: number,
  halfLife: number,
): (t: number, rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion {
  if (step <= 0)
    throw new RangeError("Spring inertialization needs a positive step");
  if (halfLife <= 0)
    throw new RangeError("Spring inertialization needs a positive halfLife");
  const [earlier, from] = source;
  const [to, later] = target;
  const offset: IAutoMovieVector3 = relativeRotationVector(to, from);
  const velocity: IAutoMovieVector3 = V.scale(
    V.subtract(
      relativeRotationVector(earlier, from),
      relativeRotationVector(to, later),
    ),
    1 / step,
  );
  const decay = prepareSpringInertialVector(offset, velocity, halfLife);
  return (t: number, rotation: IAutoMovieQuaternion): IAutoMovieQuaternion =>
    Q.normalize(Q.multiply(Q.fromAxisAngleVector(decay(t)), rotation));
}

/**
 * Prepare a stateless closed-form critically damped rigid transform carry into
 * a live target transform at a cut.
 *
 * Adapted from orangeduck/Spring-It-On@4d97b497a7 common.h:394-404 and
 * inertialization.c:5-23 (MIT). Evaluates purely from elapsed time `t` with
 * zero mutable frame history.
 */
export function prepareSpringInertialTransform(
  source: readonly [before: IAutoMovieTransform, cut: IAutoMovieTransform],
  target: readonly [cut: IAutoMovieTransform, after: IAutoMovieTransform],
  step: number,
  halfLife: number,
): (t: number, frame: IAutoMovieTransform) => IAutoMovieTransform {
  const [earlier, from] = source;
  const [to, later] = target;
  const offset: IAutoMovieVector3 = V.subtract(from.translation, to.translation);
  const velocity: IAutoMovieVector3 = V.scale(
    V.subtract(
      V.subtract(from.translation, earlier.translation),
      V.subtract(later.translation, to.translation),
    ),
    1 / step,
  );
  const rotation = prepareSpringInertialRotation(
    [earlier.rotation, from.rotation],
    [to.rotation, later.rotation],
    step,
    halfLife,
  );
  const decay = prepareSpringInertialVector(offset, velocity, halfLife);
  return (t: number, frame: IAutoMovieTransform): IAutoMovieTransform => ({
    translation: V.add(frame.translation, decay(t)),
    rotation: rotation(t, frame.rotation),
    scale: { ...frame.scale },
  });
}
