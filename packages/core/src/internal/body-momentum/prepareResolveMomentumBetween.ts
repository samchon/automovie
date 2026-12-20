import {
  AutoMovieGeometryPhysicalInertiaOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieQuaternion,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMomentumMeasure } from "./IMomentumMeasure";
import type { IPosedBody } from "./IPosedBody";

const preparePhysicalInertiaSpin = AutoMovieGeometryPhysicalInertiaOperations.preparePhysicalInertiaSpin;
const inverse = AutoMovieGeometryQuaternion.inverse;
const multiply = AutoMovieGeometryQuaternion.multiply;
const prepareSlerp = AutoMovieGeometryQuaternion.prepareSlerp;
const rotationVectorLog = AutoMovieGeometryRotationOperations.rotationVectorLog;
const add = AutoMovieGeometryVector3.add;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

export function prepareResolveMomentumBetween(
  model: IAutoMovieResolveCenterOfMass.IModel,
): (
  before: IPosedBody,
  after: IPosedBody,
  duration: number,
) => IMomentumMeasure {
  return (
    before: IPosedBody,
    after: IPosedBody,
    duration: number,
  ): IMomentumMeasure => {
    if (duration <= 0)
    throw new Error(`The momentum needs a positive interval, got ${duration}`);
    const reciprocal: number = 1 / duration;
    const centre: IAutoMovieVector3 = add(before.centre, after.centre);
    centre.x *= 0.5;
    centre.y *= 0.5;
    centre.z *= 0.5;
    const velocity: IAutoMovieVector3 = subtract(after.centre, before.centre);
    velocity.x *= reciprocal;
    velocity.y *= reciprocal;
    velocity.z *= reciprocal;

  // Orbital plus spin momentum of each segment at the interval's middle.
    let angularX: number = 0;
    let angularY: number = 0;
    let angularZ: number = 0;
    for (let i: number = 0; i < before.parts.length; i++) {
      const p0: IAutoMovieCombinePhysicalMassProperties.IPart = before.parts[i]!;
      const p1: IAutoMovieCombinePhysicalMassProperties.IPart = after.parts[i]!;

    // Retain mean-then-offset and chord-then-reciprocal association.
      const x: number = (p0.centerOfMass.x +
        p1.centerOfMass.x) * 0.5 -
        centre.x;
      const y: number = (p0.centerOfMass.y +
        p1.centerOfMass.y) * 0.5 -
        centre.y;
      const z: number = (p0.centerOfMass.z +
        p1.centerOfMass.z) * 0.5 -
        centre.z;
      const vx: number = (p1.centerOfMass.x - p0.centerOfMass.x) * reciprocal;
      const vy: number = (p1.centerOfMass.y - p0.centerOfMass.y) * reciprocal;
      const vz: number = (p1.centerOfMass.z - p0.centerOfMass.z) * reciprocal;
      const w: IAutoMovieVector3 =
      rotationVectorLog(
        multiply(p1.inertiaRotation, inverse(p0.inertiaRotation)),
      );
      w.x *= reciprocal;
      w.y *= reciprocal;
      w.z *= reciprocal;
      const middle: IAutoMovieQuaternion = prepareSlerp(
      p0.inertiaRotation,
      p1.inertiaRotation,
    )(0.5);
      const spin: IAutoMovieVector3 =
      preparePhysicalInertiaSpin(p0)(middle, w);

    // m ((middle - centre) cross velocity) + spin, followed by the same
    // left-to-right model-order addition as the vector accumulation.
      angularX += (y * vz - z * vy) * p0.mass + spin.x;
      angularY += (z * vx - x * vz) * p0.mass + spin.y;
      angularZ += (x * vy - y * vx) * p0.mass + spin.z;
    }
    return {
      centre,
      velocity,
      linear: scale(velocity, model.mass),
      angular: { x: angularX, y: angularY, z: angularZ },
    };
  };
}
