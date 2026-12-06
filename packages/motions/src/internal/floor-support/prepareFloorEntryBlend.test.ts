import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFloorEntryBlend } from "./prepareFloorEntryBlend";
import { prepareHips } from "./prepareHips";

describe("prepareFloorEntryBlend", () => {
  const from: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 1.2, z: 0 },
    yaw: 170,
    pitch: 0,
    roll: 0,
    joints: { spine: [0, 0, 0] },
    limbs: {},
  };
  const to: IAutoMovieMotionHumanPosture = {
    root: { x: 0.4, y: 1.2, z: -0.2 },
    yaw: -170,
    pitch: 30,
    roll: 10,
    joints: { spine: [20, 0, 0] },
    limbs: {},
  };

  test("returns each end posture itself at and beyond its weight", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const blend = prepareFloorEntryBlend(body, from, to);
    assert.equal(blend(0), from);
    assert.equal(blend(-0.5), from);
    assert.equal(blend(1), to);
    assert.equal(blend(1.5), to);
  });

  test("turns the heading the short way round and tilts by the weight", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const half: IAutoMovieMotionHumanPosture = prepareFloorEntryBlend(body, from, to)(0.5);
    assert.ok(Math.abs(half.yaw - 180) <= 1e-9, `${half.yaw}`);
    assert.ok(Math.abs(half.pitch - 15) <= 1e-9);
    assert.ok(Math.abs(half.roll - 5) <= 1e-9);
    assert.deepEqual(half.limbs, {});
  });

  test("carries the hips joint along the straight line between its two places", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const hips = prepareHips(body);
    const a = hips(from);
    const b = hips(to);
    const blend = prepareFloorEntryBlend(body, from, to);
    for (const w of [0.25, 0.5, 0.75]) {
      const at = hips(blend(w));
      // A floor rise only lifts the body, so the level coordinates stay on the line.
      assert.ok(Math.abs(at.x - (a.x + (b.x - a.x) * w)) <= 1e-9, `x at ${w}`);
      assert.ok(Math.abs(at.z - (a.z + (b.z - a.z) * w)) <= 1e-9, `z at ${w}`);
      assert.ok(at.y >= a.y + (b.y - a.y) * w - 1e-9, `y at ${w}`);
    }
  });
});
