import assert from "node:assert/strict";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import { describe, test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";
import { humanSternoclavicularOf } from "./humanSternoclavicularOf";

describe("humanSternoclavicularOf", () => {
  const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve({
    ...createHumanParameterExample(),
    body: { anatomy: { sex: "female", stature: 1600, suprasternaleHeight: 1300 } },
  });

  test("stands ahead of the shoulder joint and near the median plane at the notch's height", () => {
    // The source model: 23.9 mm ahead and 25.5 mm out for a joint 170 mm out.
    const [forward, height, lateral] = humanSternoclavicularOf(measures, [5, 1290, 170]);
    assert.ok(Math.abs(forward - (5 + 23.9)) <= 0.05, `${forward}`);
    assert.equal(height, 1300);
    assert.ok(Math.abs(lateral - 25.5) <= 0.05, `${lateral}`);
  });

  test("scales its offsets with the shoulder joint's distance from the median plane", () => {
    const at = (out: number): AutoMovieVector3Tuple => humanSternoclavicularOf(measures, [0, 1290, out]);
    const [narrow, wide] = [at(140), at(210)];
    assert.ok(Math.abs(wide[0] / narrow[0] - 1.5) <= 1e-12);
    assert.ok(Math.abs(wide[2] / narrow[2] - 1.5) <= 1e-12);
    assert.equal(wide[1], narrow[1]);
  });
});
