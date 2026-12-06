import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanGroupArticulation } from "./IHumanGroupArticulation";
import { prepareHumanGroupTranslation } from "./prepareHumanGroupTranslation";
import { readHumanGroupPhaseBoundaries } from "./readHumanGroupPhaseBoundaries";

/** A root sliding along +X with keys at 0, 2 and 4 s. */
const SLIDE: IAutoMovieMotionHumanPreparedCurve = {
  times: [0, 2, 4],
  width: 3,
  degree: 1,
  coefficients: [0, 1, 0, 0, 0, 0, 2, 0.5, 0, 0, 0, 0],
};

const held = () => prepareHumanGroupTranslation(undefined, 0);
const articulated = (keys: number[]): IHumanGroupArticulation => ({
  success: true,
  keys,
  speed: () => ({ distance: 0, angle: 0 }),
});

describe("readHumanGroupPhaseBoundaries", () => {
  test("gives a pair that neither turns nor travels no phases", () => {
    const fixed = { translation: held(), articulation: undefined };
    assert.equal(readHumanGroupPhaseBoundaries(fixed, fixed, [{ start: 1, end: 2 }], 0, 3), undefined);
  });

  test("cuts at both ends, at interior keys of either member and at every link endpoint, ascending and distinct", () => {
    const sliding = { translation: prepareHumanGroupTranslation(SLIDE, 0), articulation: undefined };
    const fixed = { translation: held(), articulation: undefined };
    const interior: number[] = sliding.translation.keys.filter((time: number) => 1 < time && time < 3.5);
    assert.ok(interior.includes(2));
    assert.deepEqual(
      readHumanGroupPhaseBoundaries(sliding, fixed, [{ start: 1, end: 2.5 }, { start: 1.5, end: 3.5 }], 1, 3.5),
      [...new Set([1, 3.5, ...interior, 1.5, 2.5])].sort((a: number, b: number) => a - b),
    );
  });

  test("drops keys outside the group's window and keeps an articulated pair phased", () => {
    const fixed = { translation: held(), articulation: undefined };
    const turning = { translation: held(), articulation: articulated([0.5, 2.2, 9]) };
    assert.deepEqual(readHumanGroupPhaseBoundaries(fixed, turning, [], 1, 3), [1, 2.2, 3]);
  });
});
