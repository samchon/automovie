import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMoviePhysicalProfile as P,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalFixtures } from "../../../../tooling/test-runner/src/support/engine/PhysicalFixtures";
import { PhysicalTolerance } from "../../../../tooling/test-runner/src/support/engine/PhysicalTolerance";

/**
 * Joint gains include an attached payload through a tiny intermediate carrier.
 *
 * Scenarios:
 *
 * 1. Analytic z inertia is sum(Icom + m r²) about the actual hinge.
 * 2. Torque budget includes the downstream payload's mass.
 * 3. Active axial gains retain the transverse load bound for later bent poses.
 * 4. Passive damping is independent from active tracking gains.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies how downstream attached mass and inertia influence a joint's torque budget and gain axes.
 * @evidence contracts/development/testing.md#behavioral-verification Derives actuators from a short carrier and its payload, checking active and passive outputs at the owning solver entry.
 * @evidence contracts/development/testing.md#independent-expectations The downstream sum uses Icom + mr² about the hinge. Independently declared mass and passive friction determine torque scale and damping, while an axial gain retains the transverse bound.
 */
export function test_engine_physics_derive_physical_actuators(): void {
  const profile: P = PhysicalFixtures.sphere();
  const carrier: IAutoMoviePhysicalSegment = structuredClone(
    profile.segments[0]!,
  );
  carrier.bone = "carrier";
  carrier.neutral.position = { x: 0, y: 0, z: 0 };
  carrier.mass = 0.01;
  carrier.centerOfMass = { x: 0, y: 0, z: 0 };
  carrier.inertia = { x: 0.001, y: 0.001, z: 0.001 };
  const payload: IAutoMoviePhysicalSegment = structuredClone(carrier);
  payload.bone = "payload";
  payload.mass = 2;
  payload.neutral.position = { x: 1, y: 0, z: 0 };
  payload.inertia = { x: 0.2, y: 0.2, z: 0.2 };
  const identity: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const hinge: IAutoMoviePhysicalJoint = {
    id: "hinge",
    parent: "root",
    child: "carrier",
    parentFrame: identity,
    childFrame: identity,
    axes: (["x", "z"] as const).map(
      (axis: "x" | "z"): IAutoMoviePhysicalJointAxis => ({
        axis,
        minimum: -1,
        maximum: 1,
        stiffness: 0,
        damping: 0,
        maximumTorque: 1,
        channel: axis,
      }),
    ),
  };
  const fixed: IAutoMoviePhysicalJoint = {
    id: "attachment",
    parent: "carrier",
    child: "payload",
    parentFrame: identity,
    childFrame: identity,
    axes: [],
  };
  const joints: IAutoMoviePhysicalJoint[] = AutoMovieEnginePhysics.derivePhysicalActuators(
    [...profile.segments, carrier, payload],
    [hinge, fixed],
    { frequency: 10, dampingRatio: 1, torquePerKg: 3, passiveRate: 5 },
  );
  TestValidator.predicate(
    "downstream transverse inertia",
    Math.abs(joints[0]!.axes[1]!.stiffness - 220.1) <
      PhysicalTolerance.ACCUMULATED,
  );
  TestValidator.predicate(
    "active axial gain retains the transverse load bound",
    Math.abs(joints[0]!.axes[0]!.stiffness - 220.1) <
      PhysicalTolerance.ACCUMULATED,
  );
  TestValidator.predicate(
    "downstream torque mass",
    Math.abs(joints[0]!.axes[1]!.maximumTorque - 6.03) <
      PhysicalTolerance.ACCUMULATED,
  );
  TestValidator.predicate(
    "declared passive friction",
    Math.abs(joints[0]!.axes[1]!.passiveDamping! - 11.005) <
      PhysicalTolerance.ACCUMULATED,
  );
}
