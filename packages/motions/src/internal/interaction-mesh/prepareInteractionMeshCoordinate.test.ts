import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareInteractionMeshCoordinate } from "./prepareInteractionMeshCoordinate";

describe("prepareInteractionMeshCoordinate", () => {
  test("reads the weighted sum of the indexed coordinates only", () => {
    const read = prepareInteractionMeshCoordinate([4, 1], [0.5, -2]);
    assert.equal(read(Float64Array.from([9, 3, 9, 9, 8, 9])), 0.5 * 8 - 2 * 3);
  });

  test("accumulates a repeated index and reads zero with no terms", () => {
    assert.equal(prepareInteractionMeshCoordinate([2, 2], [1, 3])(Float64Array.from([0, 0, 0.25])), 1);
    assert.equal(prepareInteractionMeshCoordinate([], [])(Float64Array.from([1, 2])), 0);
  });

  test("is linear in the state", () => {
    const read = prepareInteractionMeshCoordinate([0, 2], [1.5, 0.25]);
    const x = Float64Array.from([1, 7, 2]);
    const y = Float64Array.from([-3, 1, 4]);
    const sum = x.map((value: number, i: number) => 2 * value + y[i]!);
    assert.equal(read(sum), 2 * read(x) + read(y));
  });
});
