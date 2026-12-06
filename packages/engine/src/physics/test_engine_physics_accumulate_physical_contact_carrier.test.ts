import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEngineXpbdBody,
  AutoMovieEngineXpbdWorld,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { PhysicalPointFixtures } from "../../../../tooling/test-runner/src/support/engine/PhysicalPointFixtures";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A contact point only has Jacobian columns on its actual carrier's ancestor
 * path.
 *
 * Scenarios:
 *
 * 1. A point on the first of two hinges is invariant under the distal hinge.
 * 2. A distal point has both independently derived lever arms, with either
 *    virtual-work direction.
 * 3. A translated, rotated world and an independent 90-degree joint frame preserve
 *    the analytic local moments.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies a contact Jacobian's carrier ancestry, including rotated parent frames and the virtual-work sign on either link.
 * @evidence contracts/development/testing.md#behavioral-verification Accumulates motor torques for points carried by each hinge of a typed two-joint assembly with transformed world and joint frames.
 * @evidence contracts/development/testing.md#independent-expectations Analytic lever arms give zero on the distal joint for a proximal point and both columns for a distal point under either virtual-work direction.
 */
export function test_engine_physics_accumulate_physical_contact_carrier(): void {
  const identity: IAutoMovieRigidTransform["rotation"] = {
    x: 0,
    y: 0,
    z: 0,
    w: 1,
  };
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const diagonal: number = Math.sqrt(1 / 3);
  const rotatedWorld = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: diagonal,
    y: diagonal,
    z: diagonal,
  })(40);
  const rotatedFrame = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  })(90);
  const chain: readonly string[] = ["carrier", "source"];
  for (const transformed of [false, true]) {
    const profile: IAutoMoviePhysicalProfile = PhysicalPointFixtures.profile();
    const [proximal, distal] = profile.joints;
    distal!.axes = [
      {
        ...proximal!.axes[0]!,
        channel: "source.turn",
        minimum: -Math.PI / 2,
      },
    ];
    const rotation = transformed ? rotatedWorld : identity;
    const translation: IAutoMovieVector3 = transformed
      ? { x: 2, y: -3, z: 1 }
      : zero;
    const axis = transformed ? "y" : "z";
    const frame = transformed ? rotatedFrame : identity;
    for (const joint of [proximal!, distal!]) {
      joint.parentFrame.rotation = frame;
      joint.childFrame.rotation = frame;
      joint.axes[0]!.axis = axis;
    }

    const world = new AutoMovieEngineXpbdWorld(zero);
    const segments: AutoMovieEngineXpbdBody[] = profile.segments.map(
      (segment: IAutoMoviePhysicalSegment): AutoMovieEngineXpbdBody => {
        const body = world.createBody(true, {
          position: AutoMovieEngineVector3.add(
            translation,
            AutoMovieEngineQuaternion.rotateVector(
              rotation,
              segment.neutral.position,
            ),
          ),
          rotation,
        });
        body.setMass(
          segment.mass,
          segment.centerOfMass,
          segment.inertia,
          segment.inertiaRotation,
        );
        return body;
      },
    );
    const force = AutoMovieEngineQuaternion.rotateVector(rotation, {
      x: 0,
      y: 1,
      z: 0,
    });
    for (const carrier of chain) {
      const onProximal = carrier === "carrier";
      const accumulate =
        AutoMovieEnginePhysics.prepareAccumulatePhysicalMotorTorques({
          profile,
          chain,
          carrier,
        });
      const lever: number = onProximal ? 0.5 : 1.5;
      const point = AutoMovieEngineVector3.add(
        translation,
        AutoMovieEngineQuaternion.rotateVector(rotation, {
          x: lever,
          y: 1,
          z: 0,
        }),
      );
      const torques: (IAutoMovieVector3 | undefined)[] = [];
      for (const reverse of [false, true]) {
        const sign: number = reverse ? -1 : 1;
        // The prepared result follows the profile's joint order.
        const [proximalTorque, distalTorque] = accumulate({
          segments,
          point,
          force,
          torque: zero,
          reverse,
          torques,
        });
        TestValidator.predicate(
          "actual transformed carrier lever and parent joint frame",
          vclose(proximalTorque!, { ...zero, [axis]: sign * lever }),
        );
        if (onProximal) assert.equal(distalTorque, undefined);
        else
          TestValidator.predicate(
            "distal carrier retains both true columns",
            vclose(distalTorque!, { ...zero, [axis]: sign * 0.5 }),
          );
        assert.equal(torques.length, 0);
      }
    }
  }
}
