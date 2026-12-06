import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDoubleScullArchetype } from "./createDoubleScullArchetype";

describe("createDoubleScullArchetype", (): void => {
  test("builds the fixed 9.4 m shell with 2.9 m sculls", (): void => {
    const scull = createDoubleScullArchetype({}, 3);
    assert.equal(scull.dimensions.length, 9.4);
    assert.equal(scull.dimensions.oarLength, 2.9);
  });

  test("puts the bow seat 0.83 m ahead of amidships and the stroke seat 0.96 m behind", (): void => {
    const scull = createDoubleScullArchetype();
    const bow: IAutoMovieAffordance = scull.affordance("bowSlide");
    const stroke: IAutoMovieAffordance = scull.affordance("strokeSlide");
    assert.ok(Math.abs(bow.frame.translation.z - 0.83) < 1e-12);
    assert.ok(Math.abs(stroke.frame.translation.z + 0.96) < 1e-12);
  });
});
