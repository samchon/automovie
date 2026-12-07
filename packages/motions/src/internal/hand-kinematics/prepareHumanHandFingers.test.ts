import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { prepareHumanHandFingers } from "./prepareHumanHandFingers";

test(
  "interpolates the held or relaxed fingers and applies curl only to fingers",
  () => {
    const read = prepareHumanHandFingers("left", "fist", 0);
    const full: IAutoMovieMotionHumanPosture["joints"] = read(1);
    const none: IAutoMovieMotionHumanPosture["joints"] = read(0);
    assert.ok(
      Object.keys(full).length === 15 &&
      full.leftIndexProximal![0] === 85 &&
      full.leftLittleDistal![0] === 90 &&
      full.leftThumbProximal![0] === 40 &&
      none.leftIndexProximal![0] === 35 &&
      none.leftLittleDistal![0] === 20 &&
      none.leftThumbProximal![0] === 25,
      "the fist and the cascade",
    );
    const half: IAutoMovieMotionHumanPosture["joints"] =
      prepareHumanHandFingers("left", "fist", 10)(0.5);
    assert.ok(
      nclose(half.leftIndexProximal![0], (35 + 85 + 10) / 2, 1e-12) &&
      nclose(half.leftThumbProximal![0], (25 + 40) / 2, 1e-12),
      "halfway under a curl",
    );
    const held: IAutoMovieMotionHumanPosture["joints"] = {
      leftIndexProximal: [30, 0, 0],
    };
    assert.ok(nclose(read(0.5, held).leftIndexProximal![0], (30 + 85) / 2, 1e-12));
  },
);

test(
  "writes bit-identically into an existing `into` map, preserves unrelated joints and leaves `held` unmutated",
  () => {
    const read = prepareHumanHandFingers("right", "fist", 12);
    const held: IAutoMovieMotionHumanPosture["joints"] = {
      rightIndexProximal: [22, 0, 0],
      rightThumbProximal: [18, 0, 0],
      spine: [5, -2, 1],
    };
    const heldSnapshot = JSON.stringify(held);

    const fresh = read(0.35, held);
    const into: IAutoMovieMotionHumanPosture["joints"] = {
      spine: [5, -2, 1],
      leftUpperArm: [10, 20, 30],
    };
    const returned = read(0.35, held, into);

    assert.equal(returned, into);
    assert.deepEqual(into.spine, [5, -2, 1]);
    assert.deepEqual(into.leftUpperArm, [10, 20, 30]);
    assert.equal(JSON.stringify(held), heldSnapshot);

    for (const [bone, freshAngles] of Object.entries(fresh)) {
      const targetAngles = into[bone as keyof typeof into];
      assert.ok(targetAngles !== undefined, `missing ${bone}`);
      assert.notEqual(targetAngles, freshAngles);
      for (let i: number = 0; i < 3; ++i)
        assert.ok(Object.is(targetAngles[i], freshAngles![i]), `${bone}[${i}]`);
    }
  },
);
