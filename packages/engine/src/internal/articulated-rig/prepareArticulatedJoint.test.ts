import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareArticulatedJoint } from "./prepareArticulatedJoint";

describe("prepareArticulatedJoint", () => {
  test("keeps a fixed joint fixed", () => {
    assert.deepEqual(prepareArticulatedJoint({ type: "fixed" }, "lid"), { type: "fixed" });
  });

  test("normalizes a revolute axis and copies its range and interlock", () => {
    assert.deepEqual(
      prepareArticulatedJoint(
        { type: "revolute", axis: { x: 0, y: 0, z: 2 }, limit: { type: "range", min: -30, max: 60 }, interlock: { by: "latch", free: { type: "range", min: 0, max: 5 } } },
        "lid",
      ),
      {
        type: "revolute",
        axis: { x: 0, y: 0, z: 1 },
        limit: { min: -30, max: 60 },
        coupling: null,
        interlock: { by: "latch", free: { type: "range", min: 0, max: 5 } },
      },
    );
  });

  test("leaves a continuous joint unlimited", () => {
    const joint = prepareArticulatedJoint({ type: "continuous", axis: { x: 3, y: 0, z: 0 } }, "wheel");
    assert.deepEqual(joint, { type: "continuous", axis: { x: 1, y: 0, z: 0 }, limit: null, coupling: null, interlock: null });
  });

  test("refuses a zero axis under the joint's label", () => {
    assert.throws(() => prepareArticulatedJoint({ type: "continuous", axis: { x: 0, y: 0, z: 0 } }, "wheel"), /Articulated wheel needs a nonzero axis/);
  });

  test("normalizes spherical axes, copies the limit and the locked axes", () => {
    const locked: ("flexion" | "abduction" | "twist")[] = ["twist"];
    const joint = prepareArticulatedJoint(
      {
        type: "spherical",
        axes: { flexion: { x: 2, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 3 }, twist: { x: 0, y: 4, z: 0 }, twistPlacement: "distal" },
        limit: { type: "free" },
        locked,
      },
      "ball",
    );
    assert.deepEqual(joint, {
      type: "spherical",
      axes: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 }, twistPlacement: "distal" },
      limit: { type: "free" },
      locked: ["twist"],
    });
    assert.ok(joint.type === "spherical" && joint.locked !== locked);
  });

  test("refuses degenerate spherical axes as a range error under the label", () => {
    assert.throws(
      () =>
        prepareArticulatedJoint(
          { type: "spherical", axes: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 1, y: 0, z: 0 }, twist: { x: 0, y: 0, z: 0 } }, limit: { type: "free" } },
          "ball",
        ),
      (error: unknown) => error instanceof RangeError && error.message.startsWith("ball.axes"),
    );
  });
});
