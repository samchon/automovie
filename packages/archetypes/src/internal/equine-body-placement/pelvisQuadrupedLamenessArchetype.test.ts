import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pelvisQuadrupedLamenessArchetype } from "./pelvisQuadrupedLamenessArchetype";

describe("pelvisQuadrupedLamenessArchetype", (): void => {
  test("starts at 3 mm of pelvic asymmetry and scales by grade", (): void => {
    assert.ok(nclose(pelvisQuadrupedLamenessArchetype("subtle"), 0.003, 1e-15));
    assert.ok(nclose(pelvisQuadrupedLamenessArchetype("mild"), 0.006, 1e-15));
    assert.ok(nclose(pelvisQuadrupedLamenessArchetype("moderate"), 0.012, 1e-15));
  });
});
