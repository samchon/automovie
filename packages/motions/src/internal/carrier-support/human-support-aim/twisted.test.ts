import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { turned } from "./turned";
import { twisted } from "./twisted";

describe("twisted", () => {
  test("adds the whole yaw to the trunk's turn, keeping the other axes", () => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      hips: [3, 0, 4],
      spine: [10, 2, -6],
      chest: [5, -1, 8],
      neck: [0, 0, 7],
    };
    for (const yaw of [-30, 12, 45]) {
      const out: IAutoMovieMotionHumanPosture["joints"] = twisted(joints, yaw);
      assert.ok(Math.abs(turned(out) - (turned(joints) + yaw)) < 1e-12);
      assert.deepEqual(out.hips, joints.hips);
      assert.deepEqual(out.neck, joints.neck);
      assert.deepEqual([out.spine![0], out.spine![1]], [10, 2]);
      assert.deepEqual([out.chest![0], out.chest![1]], [5, -1]);
    }
  });

  test("gives the chest more of the turn than the spine", () => {
    const out: IAutoMovieMotionHumanPosture["joints"] = twisted({}, 20);
    assert.ok(out.chest![2] > out.spine![2] && out.spine![2] > 0);
    assert.ok(Math.abs(out.chest![2] + out.spine![2] - 20) < 1e-12);
    assert.deepEqual([out.chest![0], out.chest![1]], [0, 0]);
  });

  test("adds the chest's and the spine's shares of the yaw and keeps the rest", () => {
    const joints = { chest: [1, 2, 3] as [number, number, number], hips: [4, 5, 6] as [number, number, number] };
    assert.deepEqual(twisted(joints, 10), {
      chest: [1, 2, 9],
      spine: [0, 0, 4],
      hips: [4, 5, 6],
    });
  });

  test("returns the joints themselves for no yaw", () => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = { chest: [1, 2, 3] };
    assert.equal(twisted(joints, 0), joints);
  });
});
