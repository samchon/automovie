import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareSpringInertialVector } from "./prepareSpringInertialVector";
import { relativeRotationVector } from "./relativeRotationVector";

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
