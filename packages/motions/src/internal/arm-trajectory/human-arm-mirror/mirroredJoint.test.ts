import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { mirroredJoint } from "./mirroredJoint";

describe("mirroredJoint", () => {
  test("moves a sided joint to the other side with its clinical angles", () => {
    assert.deepStrictEqual(
      mirroredJoint({ bone: "leftUpperArm", flexion: 30, abduction: 15, twist: -10 }),
      { bone: "rightUpperArm", flexion: 30, abduction: 15, twist: -10 },
    );
  });

  test("negates a central joint's abduction and twist and keeps its flexion", () => {
    assert.deepStrictEqual(
      mirroredJoint({ bone: "spine", flexion: 12, abduction: 7, twist: -3 }),
      { bone: "spine", flexion: 12, abduction: -7, twist: 3 },
    );
  });

  test("keeps a central joint's absent angles absent", () => {
    assert.deepStrictEqual(
      mirroredJoint({ bone: "neck", flexion: 5, abduction: null, twist: null }),
      { bone: "neck", flexion: 5, abduction: null, twist: null },
    );
  });

  test("is its own inverse", () => {
    for (const joint of [
      { bone: "rightLowerArm", flexion: 80, abduction: 0, twist: 45 },
      { bone: "chest", flexion: -4, abduction: 2.5, twist: 0 },
    ] as const)
      assert.deepStrictEqual(mirroredJoint(mirroredJoint(joint)), joint);
  });

  test("returns fresh unaliased poses and preserves IEEE 754 signed-zero parity for sided and central bones", () => {
    const sided = { bone: "leftHand" as const, flexion: -0, abduction: 0, twist: -0 };
    const mirroredSided = mirroredJoint(sided);
    assert.notEqual(mirroredSided, sided);
    assert.equal(mirroredSided.bone, "rightHand");
    assert.ok(Object.is(mirroredSided.flexion, -0));
    assert.ok(Object.is(mirroredSided.abduction, 0));
    assert.ok(Object.is(mirroredSided.twist, -0));

    const central = { bone: "spine" as const, flexion: -0, abduction: 0, twist: -0 };
    const mirroredCentral = mirroredJoint(central);
    assert.notEqual(mirroredCentral, central);
    assert.equal(mirroredCentral.bone, "spine");
    assert.ok(Object.is(mirroredCentral.flexion, -0));
    assert.ok(Object.is(mirroredCentral.abduction, -0));
    assert.ok(Object.is(mirroredCentral.twist, 0));
  });
});
