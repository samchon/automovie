import assert from "node:assert/strict";
import { test } from "vitest";

import { declareJointedLegs } from "./declareJointedLegs";
import { mirrorLegs } from "./mirrorLegs";

test("bends each leg in its own upright plane and keeps its knees from turning sideways", (): void => {
  const { joints } = declareJointedLegs<"length">(
    mirrorLegs("Leg", [
      [
        [0.1, 0.3, 0],
        [0.4, 0.7, 0.2],
        [0.7, 0, 0.5],
        [0.8, 0, 0.6],
      ],
    ]),
    { dimension: "length" },
    0.01,
    "#000000",
  );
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
      assert.equal(y, 0);
      assert.ok(Math.abs(x * sign * 0.7 + z * 0.6) <= 1e-12);
      assert.ok(Math.abs(Math.hypot(x, z) - Math.hypot(0.7, 0.6)) <= 1e-12);
      const locked = number === 1 ? undefined : { min: 0, max: 0 };
      assert.deepEqual(joint.abduction, locked);
      assert.deepEqual(joint.twist, locked);
      assert.equal(joint.flexion, undefined);
    }
});
