import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { M_AVERAGE } from "../../../../../../test/src/support/people/M_AVERAGE";
import { assert, test } from "../../../../../../test/src/support/unit";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_BODY_BREADTHS_WAIST_BREADTH_ON_WAIST } from "../../body-anatomy/body-breadths/HUMAN_BODY_BREADTHS_WAIST_BREADTH_ON_WAIST";
import { HUMAN_BODY_BREADTHS_WAIST_DEPTH_ON_WAIST } from "../../body-anatomy/body-breadths/HUMAN_BODY_BREADTHS_WAIST_DEPTH_ON_WAIST";
import { humanLumbarSectionBox } from "./humanLumbarSectionBox";

const male: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(M_AVERAGE.params);
const female: IAutoMovieHumanBodyMeasures = { ...male, sex: "female" };

test("Lumbar box keeps the girth between its rhombus and its box", () => {
  for (const measures of [male, female])
    for (const girth of [600, 800, 1100]) {
      const { breadth, depth } = humanLumbarSectionBox(measures, girth);
      assert.ok(2 * Math.hypot(breadth, depth) <= girth + 1e-9);
      assert.ok(2 * (breadth + depth) >= girth - 1e-9);
    }
});

test("Lumbar box keeps the sex's survey proportion of breadth to depth", () => {
  for (const [measures, k] of [
    [male, 1],
    [female, 0],
  ] as const) {
    const girth: number = 850;
    const b = HUMAN_BODY_BREADTHS_WAIST_BREADTH_ON_WAIST[k];
    const d = HUMAN_BODY_BREADTHS_WAIST_DEPTH_ON_WAIST[k];
    const { breadth, depth } = humanLumbarSectionBox(measures, girth);
    assert.ok(
      Math.abs(breadth / depth - (b.a + b.b * girth) / (d.a + d.b * girth)) < 1e-12,
    );
  }
});
