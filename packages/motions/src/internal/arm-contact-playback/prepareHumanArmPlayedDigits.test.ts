import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieHumanDigitGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanArmPlayedDigits } from "./prepareHumanArmPlayedDigits";

test("keeps the selected hand's digit goals and omits an empty result", () => {
  const left = prepareHumanArmPlayedDigits("left");
  const right = prepareHumanArmPlayedDigits("right");
  const leftIndex: IAutoMovieHumanDigitGoal = {
    point: { x: 0.1, y: 0.2, z: 0.3 },
    surface: "tip",
  };
  const rightLittle: IAutoMovieHumanDigitGoal = {
    point: { x: -0.1, y: 0.2, z: 0.4 },
    surface: "pad",
  };
  const mixed: IAutoMovieMotionHumanPosture["digits"] = {
    leftIndex,
    rightLittle,
  };

  assert.deepEqual(left(mixed), { leftIndex });
  assert.deepEqual(right(mixed), { rightLittle });
  assert.equal(left({ rightLittle }), undefined);
  assert.equal(right(undefined), undefined);
});
