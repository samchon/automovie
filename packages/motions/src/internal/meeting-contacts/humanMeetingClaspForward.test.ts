import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanMeetingClaspForward } from "./humanMeetingClaspForward";

const NORMALS: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 0, z: -1 },
  { x: 0.6, y: 0, z: 0.8 },
  { x: -0.28, y: 0, z: 0.96 },
];

describe("humanMeetingClaspForward", () => {
  test("points the fingers level and across the clasp's normal", () => {
    for (const normal of NORMALS)
      for (const side of ["left", "right"] as const) {
        const forward: IAutoMovieVector3 = humanMeetingClaspForward(normal, side);
        assert.equal(forward.y, 0);
        assert.ok(Math.abs(AutoMovieEngineVector3.dot(forward, normal)) < 1e-15);
        assert.ok(Math.abs(AutoMovieEngineVector3.length(forward) - 1) < 1e-15);
      }
  });

  test("turns the two hands' fingers opposite ways", () => {
    // normal (0.6, 0, 0.8): the right hand's fingers turn a quarter left of
    // it (-0.8, 0, 0.6), the left hand's a quarter right (0.8, 0, -0.6).
    assert.deepEqual(humanMeetingClaspForward({ x: 0.6, y: 0, z: 0.8 }, "right"), {
      x: -0.8,
      y: 0,
      z: 0.6,
    });
    assert.deepEqual(humanMeetingClaspForward({ x: 0.6, y: 0, z: 0.8 }, "left"), {
      x: 0.8,
      y: 0,
      z: -0.6,
    });
  });

  test("keeps each hand's turn with the same handedness about the world's up", () => {
    // cross(normal, forward) is straight down for the right hand and straight
    // up for the left: each palm's thumb side faces the same way on every
    // normal.
    for (const normal of NORMALS) {
      const right = AutoMovieEngineVector3.cross(normal, humanMeetingClaspForward(normal, "right"));
      const left = AutoMovieEngineVector3.cross(normal, humanMeetingClaspForward(normal, "left"));
      assert.ok(Math.abs(right.y + 1) < 1e-15, `right ${JSON.stringify(right)}`);
      assert.ok(Math.abs(left.y - 1) < 1e-15, `left ${JSON.stringify(left)}`);
    }
  });
});
