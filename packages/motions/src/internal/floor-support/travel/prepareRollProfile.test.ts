import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareRollProfile } from "./prepareRollProfile";

describe("prepareRollProfile", () => {
  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  function ball(
    bone: "hips" | "spine",
    z: number,
    radius: number,
  ): IAutoMovieMotionHumanColliders.IPlaced {
    return {
      bone,
      pose: { ...origin, position: { ...origin.position, z } },
      shapes: [{ kind: "sphere", radius, transform: origin, material: "skin", id: bone }],
    };
  }
  test("integrates a circle exactly and has no contact without a profile", () => {
    const ahead = { x: 0, y: 0, z: 1 };
    assert.equal(prepareRollProfile([], ahead), null);
    const profile = prepareRollProfile([ball("hips", 0, 0.4)], ahead);
    assert.ok(profile);
    assert.deepEqual(profile.windows, [{ start: 0, end: 1, part: "seat" }]);
    assert.ok(Math.abs(profile.at(1).travel - 0.8 * Math.PI) < 1e-12);
  });

  test("finds the transitions to a thick back even between grid angles", () => {
    for (const sign of [-1, 1]) {
      const profile = prepareRollProfile(
        [ball("hips", 0, 0.2), ball("spine", sign * 0.15, 0.3)],
        { x: 0, y: 0, z: sign },
      );
      assert.ok(profile);
      const offset: number = Math.asin(2 / 3) / (2 * Math.PI);
      assert.deepEqual(profile.windows.map((w) => w.part), ["back", "seat", "back"]);
      assert.ok(Math.abs(profile.windows[1]!.start - (0.5 + offset)) < 1e-12);
      assert.ok(Math.abs(profile.windows[1]!.end - (1 - offset)) < 1e-12);
      assert.ok(Math.abs(profile.at(0.25).height - 0.45) < 1e-12);
      assert.ok(Math.abs(profile.at(0.75).height - 0.2) < 1e-12);
    }
  });

  test("internal tangency at half a turn never assigns the inner collider", () => {
    const inner = ball("hips", 0, 0.125);
    const outer = ball("spine", 0, 0.25);
    outer.pose.position.y = -0.125;
    for (const shapes of [[inner, outer], [outer, inner]]) {
      const profile = prepareRollProfile(shapes, { x: 0, y: 0, z: 1 });
      assert.ok(profile);
      assert.deepEqual(profile.windows, [{ start: 0, end: 1, part: "back" }]);
      assert.equal(profile.at(0).height, 0.375);
      assert.equal(profile.at(0.5).height, 0.125);
    }
  });
});
