import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { limitSubdivisionRingUnit } from "./limitSubdivisionRingUnit";

describe("limitSubdivisionRingUnit", () => {
  test("normalizes a nonzero vector and names the vertex of a vanishing one", () => {
    assert.deepEqual(limitSubdivisionRingUnit([0, 3, 4], 0), [0, 0.6, 0.8]);
    assert.throws(() => limitSubdivisionRingUnit([0, 0, 0], 5), /normal at vertex 5 is undefined/);
  });
});
