import {
  IAutoMovieVector3,
  type IAutoMovieQuaternion,
  type IAutoMovieRigidTransformVelocity,
  type IAutoMovieTransform,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../../validation/AutoMovieGeometryViolationCollector";
import { inverse } from "../../rotation/quaternion/inverse";
import { multiply } from "../../rotation/quaternion/multiply";
import { normalize } from "../../rotation/quaternion/normalize";
import { rotationVectorLog } from "../../rotation/rotationVectorLog";
import { subtract } from "../../vectors/vector3/subtract";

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
  for (const frame of [previous, current]) {
    admission.unitQuaternion("rotation", frame.rotation, "WORLD rotation");
  }
  if (admission.items.length !== 0)
    throw new RangeError(
      "Rigid velocity requires translations and unit rotations",
    );

  // Left composition expresses the logarithm about WORLD axes, not old local axes.
  const relative: IAutoMovieQuaternion = normalize(
    multiply(current.rotation, inverse(previous.rotation)),
  );
  if (relative.w === 0)
    throw new RangeError(
      "Rigid velocity cannot choose an exact half-turn branch",
    );
  const turn: IAutoMovieVector3 = rotationVectorLog(relative);
  const displacement: IAutoMovieVector3 = subtract(
    current.translation,
    previous.translation,
  );

  // Divide components last so stationary frames also support subnormal intervals.
  const linear: IAutoMovieVector3 = {
    x: displacement.x / elapsedSeconds,
    y: displacement.y / elapsedSeconds,
    z: displacement.z / elapsedSeconds,
  };
  const angular: IAutoMovieVector3 = {
    x: turn.x / elapsedSeconds,
    y: turn.y / elapsedSeconds,
    z: turn.z / elapsedSeconds,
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
