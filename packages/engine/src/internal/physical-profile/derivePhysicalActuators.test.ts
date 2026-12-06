import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { PhysicalFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalFixtures";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { derivePhysicalActuators } from "./derivePhysicalActuators";

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("derivePhysicalActuators", () => {
  it("includes a payload attached through a light carrier", () => {
    const [root] = PhysicalFixtures.sphere().segments;
    const carrier: IAutoMoviePhysicalSegment = {
      ...structuredClone(root!),
      bone: "carrier",
      neutral: { ...IDENTITY },
      mass: 0.01,
      centerOfMass: { x: 0, y: 0, z: 0 },
      inertia: { x: 0.001, y: 0.001, z: 0.001 },
    };
    const payload: IAutoMoviePhysicalSegment = {
      ...structuredClone(carrier),
      bone: "payload",
      mass: 2,
      neutral: { ...IDENTITY, position: { x: 1, y: 0, z: 0 } },
      inertia: { x: 0.2, y: 0.2, z: 0.2 },
    };
    const hinge: IAutoMoviePhysicalJoint = {
      id: "hinge",
      parent: "root",
      child: "carrier",
      parentFrame: IDENTITY,
      childFrame: IDENTITY,
      axes: (["x", "z"] as const).map(
        (axis): IAutoMoviePhysicalJointAxis => ({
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
      parentFrame: IDENTITY,
      childFrame: IDENTITY,
      axes: [],
    };
    const [joint] = derivePhysicalActuators(
      [root!, carrier, payload],
      [hinge, fixed],
      { frequency: 10, dampingRatio: 1, torquePerKg: 3, passiveRate: 5 },
    );
    // Downstream transverse inertia about the hinge: 0.001 + 0.2 + 2 · 1² =
    // 2.201, so the stiffness is 2.201 · 10² = 220.1 on both axes (the axial
    // gain keeps the transverse bound), the torque budget is 3 · (0.01 + 2) =
    // 6.03 and the passive damping is 5 · 2.201 = 11.005.
    close(joint!.axes[1]!.stiffness, 220.1);
    close(joint!.axes[0]!.stiffness, 220.1);
    close(joint!.axes[1]!.maximumTorque, 6.03);
    close(joint!.axes[1]!.passiveDamping!, 11.005);
  });
});

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} vs ${expected}`);
}
