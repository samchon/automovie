import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import { prepareHumanHandFingers } from "../../internal/hand-kinematics/prepareHumanHandFingers";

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
