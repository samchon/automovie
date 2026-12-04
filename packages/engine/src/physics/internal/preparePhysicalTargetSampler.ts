import type {
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/*
 * Compile one interval's motion coefficients from copies of its two poses;
 * returned vectors are independently owned.
 */
export function preparePhysicalTargetSampler(
  before: IAutoMovieRigidTransform,
  after: IAutoMovieRigidTransform,
  rate: number,
): (ratio: number) => IAutoMovieSamplePhysicalTarget.IResult {
  const first: IAutoMovieRigidTransform = {
    position: { ...before.position },
    rotation: { ...before.rotation },
  };
  const last: IAutoMovieRigidTransform = {
    position: { ...after.position },
    rotation: { ...after.rotation },
  };
  const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    last.position,
    first.position,
  );
  const { velocity, angularVelocity }: Velocity = readVelocity(
    displacement,
    first.rotation,
    last.rotation,
    rate,
  );
  const rotate = AutoMovieEngineQuaternion.prepareSlerp(
    first.rotation,
    last.rotation,
  );
  return (ratio: number): IAutoMovieSamplePhysicalTarget.IResult => ({
    pose: {
      position: AutoMovieEngineVector3.add(
        first.position,
        AutoMovieEngineVector3.scale(displacement, ratio),
      ),
      rotation: rotate(ratio),
    },
    velocity: { ...velocity },
    angularVelocity: { ...angularVelocity },
  });
}

export namespace preparePhysicalTargetSampler {
  /* Read an interval's constant velocities where both poses are already known. */
  export function preparePhysicalTargetVelocity(
    rate: number,
  ): (before: IAutoMovieRigidTransform, after: IAutoMovieRigidTransform) => Velocity {
    return (
      before: IAutoMovieRigidTransform,
      after: IAutoMovieRigidTransform,
    ): Velocity =>
      readVelocity(
        AutoMovieEngineVector3.subtract(after.position, before.position),
        before.rotation,
        after.rotation,
        rate,
      );
  }
}

type Velocity = Pick<
  IAutoMovieSamplePhysicalTarget.IResult,
  "velocity" | "angularVelocity"
>;

/* The shared world-space finite differences of a target interval. */
function readVelocity(
  displacement: IAutoMovieVector3,
  first: IAutoMovieRigidTransform["rotation"],
  last: IAutoMovieRigidTransform["rotation"],
  rate: number,
): Velocity {
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    displacement,
    rate,
  );
  const delta: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.multiply(
      last,
      AutoMovieEngineQuaternion.inverse(first),
    );
  const sign: number = delta.w < 0 ? -1 : 1;
  const norm: number = Math.hypot(delta.x, delta.y, delta.z);
  const scale: number =
    norm < 1e-12
      ? 2 * sign * rate
      : (2 * Math.atan2(norm, Math.abs(delta.w)) * sign * rate) / norm;
  const angularVelocity: IAutoMovieVector3 = {
    x: delta.x * scale,
    y: delta.y * scale,
    z: delta.z * scale,
  };
  return { velocity, angularVelocity };
}
