import {
  AutoMovieEnginePhysicalSimulation,
  AutoMovieEnginePhysics,
  AutoMovieEngineXpbdBody,
  AutoMovieEngineXpbdWorld,
} from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalTolerance } from "../../../../tooling/test-runner/src/support/engine/PhysicalTolerance";

/**
 * A ninety-degree frame exchanges two unequal world inertia axes. Two free
 * bodies have harmonic relative inertia, independently of segment labels. A
 * translating/rotating authored target supplies the same velocities at
 * intermediate samples; a wrapped quaternion takes the short physical arc.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies both bodies' combined world-axis inertia and authored point and angular velocities from the same shortest interpolation.
 * @evidence contracts/development/testing.md#behavioral-verification Reads joint inertia after a 90-degree rotation and samples a translating and rotating target with a wrapped quaternion.
 * @evidence contracts/development/testing.md#independent-expectations Known axis moments exchange under the quarter turn and combine harmonically. Fixed endpoint displacement and the short physical turn determine velocities.
 */
export async function test_engine_physics_physical_joint_inertia(): Promise<void> {
  const world: AutoMovieEngineXpbdWorld = new AutoMovieEngineXpbdWorld({
    x: 0,
    y: 0,
    z: 0,
  });
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const child: AutoMovieEngineXpbdBody = world.createBody(true, {
    position: { x: 0, y: 0, z: 0 },
    rotation: identity,
  });
  child.setMass(1, { x: 0, y: 0, z: 0 }, { x: 2, y: 3, z: 4 }, identity);
  const parent: AutoMovieEngineXpbdBody = world.createBody(true, {
    position: { x: 0, y: 0, z: 0 },
    rotation: identity,
  });
  parent.setMass(1, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, identity);
  const inertia: ReturnType<
    ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalJointInertia>
  > = AutoMovieEnginePhysics.preparePhysicalJointInertia(
    child,
    parent,
  )({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 });
  TestValidator.predicate(
    "rotated world tensors combine both bodies harmonically",
    Math.abs(inertia.x - 0.75) < INERTIA &&
      Math.abs(inertia.y - 2 / 3) < INERTIA &&
      Math.abs(inertia.z - 0.8) < INERTIA,
  );
  const target: ReturnType<
    ReturnType<typeof AutoMovieEnginePhysicalSimulation.prepareTargetSampler>
  > = AutoMovieEnginePhysicalSimulation.prepareTargetSampler(
    { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    {
      position: { x: 3, y: 0, z: 0 },
      rotation: { x: 0, y: -Math.sin(0.1), z: 0, w: -Math.cos(0.1) },
    },
    2,
  )(0.25);
  TestValidator.predicate(
    "authored point and angular velocities share the interpolant",
    Math.abs(target.pose.position.x - 1.5) < PhysicalTolerance.ROUNDING &&
      target.velocity.x === 4 &&
      Math.abs(target.angularVelocity.y - 0.4) < PhysicalTolerance.ROUNDING,
  );
}

/**
 * How far a joint's effective inertia may stand from its closed form, kg m^2:
 * the native solver reads it in single precision, about 1e-7 of a unit.
 */
const INERTIA: number = 1e-7;
