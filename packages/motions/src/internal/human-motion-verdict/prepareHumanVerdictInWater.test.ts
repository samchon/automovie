import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanVerdictInWater } from "./prepareHumanVerdictInWater";

describe("prepareHumanVerdictInWater", () => {
  // The verdict reads only each segment's entry second and its water param.
  function segment(entryTime: number, water?: unknown): IAutoMovieMotionHumanVerdicts.ISegment {
    return {
      entryTime,
      params: water === undefined ? {} : { water },
    } as unknown as IAutoMovieMotionHumanVerdicts.ISegment;
  }

  test("reads a performer in water from the entry of an action with a water surface", () => {
    const inWater = prepareHumanVerdictInWater([
      segment(0),
      segment(2, 1.2),
      segment(5, { surface: 0.9 }),
      segment(7, {}),
    ]);
    assert.equal(inWater(1), false);
    assert.equal(inWater(2), true);
    assert.equal(inWater(4.5), true);
    assert.equal(inWater(6), true);
    assert.equal(inWater(7), false);
    assert.equal(inWater(100), false);
  });

  test("reads no water before the first action or over no actions", () => {
    assert.equal(prepareHumanVerdictInWater([segment(1, 1.2)])(0.5), false);
    assert.equal(prepareHumanVerdictInWater([])(3), false);
  });
});
