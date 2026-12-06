import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { motionHumanBody } from "../../../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_FOOT_BEARING } from "../../../foot-support/HUMAN_FOOT_BEARING";
import { STAGGER_FOOT_LIFT } from "../stagger-bounds/STAGGER_FOOT_LIFT";
import { readStaggerRise } from "./readStaggerRise";

test("places the rise where the sine lift reaches the foot's bearing height", () => {
  for (const name of ["f-small", "m-average", "m-tall"] as const) {
    const body: IAutoMovieMotionHumanBody = motionHumanBody(name);
    const rise: number = readStaggerRise(body);
    assert.ok(rise > 0 && rise < 0.5, `${name}: ${rise}`);
    const lifted: number =
      STAGGER_FOOT_LIFT * body.measure.hipHeight * Math.sin(Math.PI * rise) ** 2;
    assert.ok(Math.abs(lifted - HUMAN_FOOT_BEARING) < 1e-12, name);
  }
});

test("rises earlier for a longer leg", () => {
  assert.ok(
    readStaggerRise(motionHumanBody("m-tall")) <
      readStaggerRise(motionHumanBody("f-small")),
  );
});
