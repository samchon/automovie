import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { PhysicalFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalFixtures";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalGravityTorques } from "./preparePhysicalGravityTorques";

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** The solver's micrometre convergence on a lever of order 10 N m per metre. */
const TORQUE = 1e-5;

describe("preparePhysicalGravityTorques", () => {
  it("feeds the posed subtree mass moment forward in the motor frame", () => {
    const profile: IAutoMoviePhysicalProfile = PhysicalFixtures.sphere();
    const root: IAutoMoviePhysicalSegment = profile.segments[0]!;
    root.neutral.position = { x: 0, y: 0, z: 0 };
    const link: IAutoMoviePhysicalSegment = structuredClone(root);
    link.bone = "link";
    link.neutral.rotation = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    link.centerOfMass = { x: 0.5, y: 0, z: 0 };
    const payload: IAutoMoviePhysicalSegment = structuredClone(root);
    payload.bone = "payload";
    payload.mass = 2;
    payload.neutral.position.z = -1;
    profile.segments.push(link, payload);
    profile.mass = 4;
    profile.centerOfMass = { x: 0, y: 0, z: -0.625 };
    const joints: IAutoMoviePhysicalJoint[] = [
      {
        id: "hinge",
        parent: "root",
        child: "link",
        parentFrame: { ...IDENTITY, rotation: link.neutral.rotation },
        childFrame: IDENTITY,
        axes: [],
      },
      {
        id: "attachment",
        parent: "link",
        child: "payload",
        parentFrame: {
          position: { x: 1, y: 0, z: 0 },
          rotation: { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
        },
        childFrame: IDENTITY,
        axes: [],
      },
    ];
    profile.joints = joints;
    const world = new AutoMovieEngineXpbdWorld({ x: 0, y: 0, z: 0 });
    const bodies = profile.segments.map((segment) => {
      const body = world.createBody(true, segment.neutral);
      body.setMass(segment.mass, segment.centerOfMass, segment.inertia, segment.inertiaRotation);
      return body;
    });
    const torques = preparePhysicalGravityTorques(
      profile,
      [1, 0],
      [
        { parent: 0, child: 1 },
        { parent: 1, child: 2 },
      ],
      { x: 0, y: -9.81, z: 0 },
    )(bodies);
    // The link turned onto -Z puts 1 kg at 0.5 m and the 2 kg payload at 1 m:
    // 9.81 · (1 · 0.5 + 2 · 1) = 24.525 N m, read on the motor's local Z after
    // the quarter-turn frame and on world X at the root.
    const [hinge, distal] = torques.joints;
    assert.ok(Math.abs(hinge!.z - 24.525) < TORQUE, `${hinge!.z}`);
    assert.ok(Math.hypot(hinge!.x, hinge!.y) < TORQUE);
    assert.ok(Math.abs(torques.root.x - 24.525) < TORQUE, `${torques.root.x}`);
    assert.ok(Math.hypot(torques.root.y, torques.root.z) < TORQUE);
    // The payload's centre lies on its own attachment pivot.
    assert.ok(Math.hypot(distal!.x, distal!.y, distal!.z) < 1e-6);
  });
});
