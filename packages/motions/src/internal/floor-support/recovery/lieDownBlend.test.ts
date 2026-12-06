import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { lieDownBlend } from "./lieDownBlend";

describe("lieDownBlend", () => {
  const keys: IAutoMovieMotionHumanLieDown.IPose[] = [
    { pitch: 0, roll: 0, joints: { spine: [10, 0, -2], leftUpperLeg: [0, 4, 0] } },
    { pitch: 30, roll: 0, joints: { spine: [40, 0, -6] } },
    { pitch: 90, roll: 10, joints: { spine: [40, 0, -6], head: [20, 0, 0] } },
  ];
  const blends = lieDownBlend({ keys });

  test("prepares one blend per transition between consecutive keys", () => {
    assert.equal(blends.length, keys.length - 1);
  });

  test("starts each blend on its earlier key and ends it on the later one, a missing bone at rest", () => {
    assert.deepEqual(blends[0]!(0), { spine: [10, 0, -2], leftUpperLeg: [0, 4, 0] });
    assert.deepEqual(blends[0]!(1), { spine: [40, 0, -6], leftUpperLeg: [0, 0, 0] });
    assert.deepEqual(blends[1]!(0), { spine: [40, 0, -6], head: [0, 0, 0] });
    assert.deepEqual(blends[1]!(1), { spine: [40, 0, -6], head: [20, 0, 0] });
  });

  test("moves every angle linearly in the weight", () => {
    assert.deepEqual(blends[0]!(0.25), { spine: [17.5, 0, -3], leftUpperLeg: [0, 3, 0] });
  });
});
