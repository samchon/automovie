import assert from "node:assert/strict";
import { test } from "vitest";

import { declareJointedBuild } from "./declareJointedBuild";
import type { IJointedBuild } from "./IJointedBuild";
import { strayRides } from "./strayRides";

const LIMB: IJointedBuild.ILimb = {
  id: "Leg",
  paired: true,
  color: "#000000",
  points: [
    [0.1, 0.3, 0],
    [0.4, 0.7, 0.2],
    [0.7, 0, 0.5],
    [0.8, 0, 0.6],
  ],
  radius: 0.01,
  joints: [
    { flexion: { min: -10, max: 40 }, twist: { min: -5, max: 20 } },
    { abduction: { min: 0, max: 0 }, twist: { min: 0, max: 0 } },
  ],
  foot: true,
};

const declare = (build: IJointedBuild) =>
  declareJointedBuild<"length", string>(build, { dimension: "length" });

test("bends each limb in its own upright plane and turns its mirror image alike", (): void => {
  const { joints, entity } = declare({ bodies: [], limbs: [LIMB] });
  assert.equal(joints.length, 6);
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const)
    for (const number of [1, 2, 3]) {
      const joint = joints.find(({ id }) => id === `${side}LegJoint${number}`);
      assert.ok(joint?.kind === "ball");
      const { x, y, z } = joint.lateral as { x: number; y: number; z: number };
      // Square to the way from the hip to the foot, and level.
      assert.ok(Math.abs(y) === 0);
      assert.ok(Math.abs(x * sign * 0.7 + z * 0.6) <= 1e-12);
      assert.ok(Math.abs(Math.hypot(x, z) - Math.hypot(0.7, 0.6)) <= 1e-12);
      if (number === 1) {
        assert.deepEqual(joint.flexion, { min: -10, max: 40 });
        assert.deepEqual(
          joint.twist,
          sign > 0 ? { min: -5, max: 20 } : { min: -20, max: 5 },
        );
      } else {
        // The list ends before the third bone, which turns freely.
        assert.equal(joint.twist === undefined, number === 3);
        assert.equal(joint.flexion, undefined);
      }
    }
  assert.deepEqual(
    (entity.effectors as readonly { id: string; side?: string }[]).map(
      ({ id, side }) => [id, side],
    ),
    [
      ["leftLeg", "left"],
      ["rightLeg", "right"],
    ],
  );
});

test("carries a body and a limb by the joint of their own side or of the middle", (): void => {
  const tail: IJointedBuild.IBody = {
    id: "tail",
    color: "#000000",
    shape: { type: "rod", radius: 0.1, from: [0, 0.3, 0], to: [0, 0.3, -1] },
    joint: {
      type: "hinge",
      id: "tailHinge",
      at: [0, 0.3, 0],
      axis: [0, 1, 0],
      along: [0, 0, -1],
      travel: 30,
      reverse: 20,
    },
  };
  const claw: IJointedBuild.IBody = {
    id: "Claw",
    paired: true,
    color: "#000000",
    rides: "LegJoint3",
    shape: { type: "ellipsoid", radii: [0.1, 0.1, 0.1], at: [0.9, 0, 0.7] },
  };
  const { joints } = declare({
    bodies: [tail, claw],
    limbs: [{ ...LIMB, rides: "tailHinge" }],
  });
  const of = (name: string) => joints.find(({ id }) => id === name)!;
  assert.deepEqual(of("leftLegJoint3").carries, ["leftLegBone3", "leftClaw"]);
  assert.deepEqual(of("rightLegJoint3").carries, ["rightLegBone3", "rightClaw"]);
  assert.equal(of("rightLegJoint1").rides, "tailHinge");
  assert.equal(of("tailHinge").rides, null);
  assert.deepEqual(strayRides({ bodies: [tail, claw], limbs: [{ ...LIMB, rides: "tailHinge" }] }), []);
});

test("reports a part whose joint is not in the build and still draws it", (): void => {
  const build: IJointedBuild = {
    bodies: [{
      id: "Claw", paired: true, color: "#000000", rides: "ArmJoint1",
      shape: { type: "ellipsoid", radii: [0.1, 0.1, 0.1], at: [0.9, 0, 0.7] },
    }],
    limbs: [LIMB],
  };
  assert.deepEqual(strayRides(build).map(({ terms, minimum, reason }) => [terms, minimum, reason]), [
    [{}, 1, "leftClaw rides ArmJoint1, which is no joint of the build."],
    [{}, 1, "rightClaw rides ArmJoint1, which is no joint of the build."],
  ]);
  const { parts, joints } = declare(build);
  assert.ok(parts.some(({ id }) => id === "leftClaw"));
  assert.ok(joints.every(({ carries }) => !(carries as readonly string[]).includes("leftClaw")));
});
