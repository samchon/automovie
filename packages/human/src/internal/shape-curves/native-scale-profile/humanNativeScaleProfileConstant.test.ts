import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/AutoMovieHumanNativeScaleProfile";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanNativeScaleProfileConstant } from "./humanNativeScaleProfileConstant";

describe("humanNativeScaleProfileConstant", () => {
  test("reads one ratio pair at every station with a zero jet, no breaks and itself as the constant", () => {
    const value: AutoMovieVector2Tuple = [0.8, 1.25];
    const scale: AutoMovieHumanNativeScaleProfile.IScale = humanNativeScaleProfileConstant(value);
    value[0] = 9;
    for (const station of [-100, 0, 37.5]) {
      assert.deepEqual(scale(station), [0.8, 1.25]);
      assert.deepEqual(scale.jet(station), { value: [0.8, 1.25], first: [0, 0], second: [0, 0] });
    }
    assert.deepEqual([scale.breaks, scale.constant], [[], [0.8, 1.25]]);
  });

  test("hands out fresh pairs a caller may change", () => {
    const scale: AutoMovieHumanNativeScaleProfile.IScale = humanNativeScaleProfileConstant([2, 3]);
    scale(0)[0] = 7;
    scale.jet(0).value[1] = 7;
    assert.deepEqual(scale(1), [2, 3]);
  });

  test("refuses a ratio that is not positive", () => {
    assert.throws(() => humanNativeScaleProfileConstant([0, 1]), /positive ratios/);
    assert.throws(() => humanNativeScaleProfileConstant([1, -2]), /positive ratios/);
  });
});
