import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { headQuadrupedLamenessArchetype } from "./headQuadrupedLamenessArchetype";
import { pelvisQuadrupedLamenessArchetype } from "./pelvisQuadrupedLamenessArchetype";

describe("headQuadrupedLamenessArchetype", (): void => {
  test("starts at 6 mm of head asymmetry and scales by grade", (): void => {
    assert.ok(nclose(headQuadrupedLamenessArchetype("subtle"), 0.006, 1e-15));
    assert.ok(nclose(headQuadrupedLamenessArchetype("moderate"), 0.024, 1e-15));
  });

  test("keeps twice the pelvic asymmetry at every grade", (): void => {
    for (const grade of ["subtle", "mild", "moderate"] as const)
      assert.ok(nclose(headQuadrupedLamenessArchetype(grade), 2 * pelvisQuadrupedLamenessArchetype(grade), 1e-15));
  });
});
