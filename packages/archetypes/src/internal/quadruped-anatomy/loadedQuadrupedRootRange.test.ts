import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";
import { loadedQuadrupedRootRange } from "./loadedQuadrupedRootRange";

const BASE: IQuadrupedRootRangeConstraint = {
  attachment: { x: 0, y: 1, z: 0 },
  goal: { x: 0, y: 0, z: 0 },
  reach: { minimum: 0.1, maximum: 1 },
};

describe("loadedQuadrupedRootRange", (): void => {
  test("bears the whole load when the constraint states none", (): void => {
    assert.equal(loadedQuadrupedRootRange(BASE), 1);
  });

  test("keeps a share inside zero to one and clamps one outside", (): void => {
    assert.equal(loadedQuadrupedRootRange({ ...BASE, load: 0.3 }), 0.3);
    assert.equal(loadedQuadrupedRootRange({ ...BASE, load: 0 }), 0);
    assert.equal(loadedQuadrupedRootRange({ ...BASE, load: -1 }), 0);
    assert.equal(loadedQuadrupedRootRange({ ...BASE, load: 2 }), 1);
  });
});
