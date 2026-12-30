import {
  IAutoMovieVector3,
  type IAutoMovieQuaternion,
  type IAutoMovieRigidTransformVelocity,
  type IAutoMovieTransform,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../../validation/AutoMovieGeometryViolationCollector";
import { relativeWorldRotation } from "../../rotation/relativeWorldRotation";
import { rotationVectorLog } from "../../rotation/rotationVectorLog";

/**
 * Finite WORLD rigid-frame velocities over a positive interval: translation
 * secant in metres/second and shortest-arc rotation secant in radians/second.
 * Both frames must describe the same rigid identity in WORLD coordinates. The
 * caller owns deterministic actual sampling and selects one continuous
 * branch; these two frames cannot reveal intervening turns, constraints or
 * impacts. This is not an instantaneous derivative or a momentum estimate.
 *
 * Rotation admission uses the engine's existing 1e-6 unit-norm rule. Admitted
 * rotations are normalized into private copies for the logarithm. A computed
 * relative quaternion with exactly zero scalar component refuses because its
 * half-turn has two equally short axes. Nonpositive time, invalid components
 * or unrepresentable arithmetic throw RangeError without changing either
 * input. Scale is outside this rigid frame observation; a deforming point
 * needs its own actual point samples.
 */
export function rigidTransformVelocity(
  previous: Readonly<Pick<IAutoMovieTransform, "translation" | "rotation">>,
  current: Readonly<Pick<IAutoMovieTransform, "translation" | "rotation">>,
  elapsedSeconds: number,
): IAutoMovieRigidTransformVelocity.IResult {
  const admission: IAutoMovieViolationCollector =
    new AutoMovieGeometryViolationCollector();
  admission.positive("elapsedSeconds", elapsedSeconds, "Elapsed seconds");
  if (admission.items.length !== 0)
    throw new RangeError("Rigid velocity requires positive seconds");
  const before: IAutoMovieQuaternion = previous.rotation;
  const after: IAutoMovieQuaternion = current.rotation;
  admission.unitQuaternion("rotation", before, "WORLD rotation");
  admission.unitQuaternion("rotation", after, "WORLD rotation");
  if (admission.items.length !== 0)
    throw new RangeError(
      "Rigid velocity requires translations and unit rotations",
    );

  // Equal frames have no turn. Even a rounding residue from multiplying by
  // the inverse would become a spurious velocity over a subnormal interval.
  let angular: IAutoMovieVector3;
  if (
    (after.x === before.x && after.y === before.y &&
      after.z === before.z && after.w === before.w) ||
    (after.x === -before.x && after.y === -before.y &&
      after.z === -before.z && after.w === -before.w)
  ) {
    angular = { x: 0, y: 0, z: 0 };
  } else {
    // Left composition expresses the logarithm about WORLD axes.
    const relative: IAutoMovieQuaternion = relativeWorldRotation(after, before);
    if (relative.w === 0)
      throw new RangeError(
        "Rigid velocity cannot choose an exact half-turn branch",
      );
    angular = rotationVectorLog(relative);
    angular.x /= elapsedSeconds;
    angular.y /= elapsedSeconds;
    angular.z /= elapsedSeconds;
  }
  // Divide components last so stationary frames also support subnormal intervals.
  const start: IAutoMovieVector3 = previous.translation;
  const end: IAutoMovieVector3 = current.translation;
  const linear: IAutoMovieVector3 = {
    x: (end.x - start.x) / elapsedSeconds,
    y: (end.y - start.y) / elapsedSeconds,
    z: (end.z - start.z) / elapsedSeconds,
  };
  // The displacement and the quotients by a subnormal interval can overflow.
  if (
    Math.abs(linear.x) === Infinity ||
    Math.abs(linear.y) === Infinity ||
    Math.abs(linear.z) === Infinity ||
    Math.abs(angular.x) === Infinity ||
    Math.abs(angular.y) === Infinity ||
    Math.abs(angular.z) === Infinity
  )
    throw new RangeError("Rigid velocity arithmetic is not representable");
  return { linear, angular };
}
