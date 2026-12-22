import type { AutoMovieHumanoidBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { complementArcs } from "../swivel-arcs/complementArcs";
import { unionArcs } from "../swivel-arcs/unionArcs";
import type { ArmSwivelArcs } from "./ArmSwivelArcs";
import { intersectArmSwivelArcs } from "./intersectArmSwivelArcs";

/** A key that refuses the given parts of the turn at one joint. */
function key(
  joint: AutoMovieHumanoidBone,
  ...parts: readonly (readonly [number, number])[]
): ArmSwivelArcs {
  const refused = parts.map(([from, to]) => ({ joint, from, to, limits: [] }));
  return {
    type: "feasible",
    arcs: complementArcs(unionArcs(refused)),
    refused,
    undecided: [],
  };
}

describe("intersectArmSwivelArcs", () => {
  test("returns the common arcs with their middle and the point nearest 0", () => {
    const common = intersectArmSwivelArcs([
      key("leftUpperArm", [100, 200]),
      key("leftHand", [40, 60], [150, 300]),
    ]);
    assert.deepEqual(common, {
      type: "feasible",
      arcs: [
        { from: 60, to: 100, middle: 80, nearest: 60 },
        { from: 300, to: 400, middle: 350, nearest: 0 },
      ],
    });
  });

  test("measures the nearest point either way round", () => {
    const common = intersectArmSwivelArcs([key("leftHand", [0, 300], [340, 360])]);
    assert.ok(common.type === "feasible");
    assert.equal(common.arcs[0]!.nearest, -20);
  });

  test("keeps the whole turn when no key refuses any", () => {
    const common = intersectArmSwivelArcs([key("leftHand"), key("leftHand")]);
    assert.ok(common.type === "feasible");
    assert.deepEqual(common.arcs, [{ from: 0, to: 360, middle: 180, nearest: 0 }]);
  });

  test("names the keys and joints that conflict and leaves the rest out", () => {
    const common = intersectArmSwivelArcs([
      key("leftHand", [20, 30]),
      key("leftUpperArm", [0, 200]),
      key("leftHand", [150, 180]),
      key("leftLowerArm", [180, 360]),
    ]);
    assert.ok(common.type === "empty");
    assert.deepEqual(
      common.conflict.map(({ key: index, refusal }) => [index, refusal.joint]),
      [
        [1, "leftUpperArm"],
        [3, "leftLowerArm"],
      ],
    );
  });

  test("decides one rounding between two refusals by their own ends", () => {
    let raised: number = 0;
    let lowered: number = 0;
    for (let i: number = 1; i <= 1000; ++i) {
      // One binade apart and half a turn wide, the width rounds on a tie.
      const a: number = 64 + i / 29;
      const b: number = 200 + i / 19;
      const rebuilt: number = a + (b - a);
      if (rebuilt > b) {
        // The next key starts one rounding later, so a swivel is left.
        ++raised;
        const common = intersectArmSwivelArcs([
          key("leftUpperArm", [0, a]),
          key("leftHand", [a, b]),
          key("leftLowerArm", [rebuilt, 360]),
        ]);
        assert.ok(common.type === "feasible");
        assert.equal(common.arcs.length, 1);
        assert.equal(common.arcs[0]!.from, b);
        assert.equal(common.arcs[0]!.to, rebuilt);
      } else if (rebuilt < b) {
        // The next key starts at the same end, so none is.
        ++lowered;
        const common = intersectArmSwivelArcs([
          key("leftUpperArm", [0, a]),
          key("leftHand", [a, b]),
          key("leftLowerArm", [b, 360]),
        ]);
        assert.ok(common.type === "empty");
        assert.equal(common.conflict.length, 3);
      }
    }
    assert.ok(raised > 0 && lowered > 0);
  });

  test("never calls an undecided sector empty", () => {
    const open = key("leftHand", [0, 100], [120, 360]);
    assert.ok(open.type === "feasible");
    const common = intersectArmSwivelArcs([
      { ...open, undecided: [{ joint: "leftUpperArm", from: 90, to: 130, boundDegrees: 1e-7 }] },
    ]);
    assert.equal(common.type, "undecided");
    if (common.type === "undecided")
      assert.deepEqual(common.arcs.map(({ from, to }) => [from, to]), [[100, 120]]);
  });

  test("returns a limit no swivel changes with its key", () => {
    const limits = [
      { joint: "leftLowerArm", axis: "flexion", actualDegrees: 155, excessDegrees: 5 },
    ] as const;
    assert.deepEqual(intersectArmSwivelArcs([key("leftHand"), { type: "fixed", limits }]), {
      type: "fixed",
      key: 1,
      limits,
    });
  });
});
