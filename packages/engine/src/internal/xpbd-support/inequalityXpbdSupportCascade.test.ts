import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { inequalityXpbdSupportCascade } from "./inequalityXpbdSupportCascade";

describe("inequalityXpbdSupportCascade", () => {
  test("pairs a warm-start place with its sparse row", () => {
    const place = [0, 1, 2, 3] as [0, number, number, number];
    const indices = [0, 4];
    const weights = [1, -1];
    const inequality = inequalityXpbdSupportCascade(place, indices, weights, 0.5);
    assert.equal(inequality.place, place);
    assert.deepEqual(inequality.row, { indices, weights, value: 0.5 });
    assert.equal(inequality.row.indices, indices);
  });
});
