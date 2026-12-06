import { AutoMovieEngineVector3 } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_BEHIND_HEAD_OUTSIDE } from "./HUMAN_BEHIND_HEAD_OUTSIDE";
import { prepareRayHumanBehindHead } from "./prepareRayHumanBehindHead";

describe("prepareRayHumanBehindHead", () => {
  // The back of a head facing +Z, 0.1 m behind its centre at (0, 1.6, 0).
  const back = { x: 0, y: 1.6, z: -0.1 };
  const outward = { x: 0, y: 0, z: -1 };
  const across = { x: 1, y: 0, z: 0 };

  test("aims straight at the head's centre from behind with no turn", () => {
    const ray = prepareRayHumanBehindHead(0.1, "left")(back, outward, across)(1, 0);
    assert.ok(vclose(ray.direction, { x: 0, y: 0, z: 1 }, 1e-15));
    assert.ok(vclose(AutoMovieEngineVector3.addScaled(ray.from, ray.direction, HUMAN_BEHIND_HEAD_OUTSIDE), { x: 0, y: 1.6, z: 0 }, 1e-15));
  });

  test("turns toward the hand's own side, mirrored between the hands", () => {
    const left = prepareRayHumanBehindHead(0.1, "left")(back, outward, across)(0, 1);
    const right = prepareRayHumanBehindHead(0.1, "right")(back, outward, across)(0, 1);
    assert.ok(vclose(left.direction, { x: -1, y: 0, z: 0 }, 1e-15));
    assert.ok(vclose(right.direction, { x: 1, y: 0, z: 0 }, 1e-15));
  });

  test("passes through the centre at every turn", () => {
    const ray = prepareRayHumanBehindHead(0.1, "right")(back, outward, across);
    for (const angle of [0.3, 0.9, 1.4]) {
      const at = ray(Math.cos(angle), Math.sin(angle));
      assert.ok(vclose(AutoMovieEngineVector3.addScaled(at.from, at.direction, HUMAN_BEHIND_HEAD_OUTSIDE), { x: 0, y: 1.6, z: 0 }, 1e-12));
    }
  });
});
