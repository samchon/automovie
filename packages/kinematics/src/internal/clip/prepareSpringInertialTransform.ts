import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareSpringInertialRotation } from "./prepareSpringInertialRotation";
import { prepareSpringInertialVector } from "./prepareSpringInertialVector";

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
  const offset: IAutoMovieVector3 = V.subtract(
    from.translation,
    to.translation,
  );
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
