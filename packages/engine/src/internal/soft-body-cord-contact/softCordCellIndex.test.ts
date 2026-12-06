import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softCordCellIndex } from "./softCordCellIndex";

test("reads a segment midpoint's cell along one axis", () => {
  // Segment 0 runs from (0, -3, 4) to (3, -1, 4); its midpoint is (1.5, -2, 4).
  const predicted: Float64Array = Float64Array.from([0, -3, 4, 3, -1, 4]);
  assert.deepEqual(
    [0, 1, 2].map((axis: number): number =>
      softCordCellIndex(predicted, 1, 0, axis, 0),
    ),
    [1, -2, 4],
  );
  assert.equal(softCordCellIndex(predicted, 0.5, 0, 0, 0), 3);
});

test("measures the midpoint from the pass's origin", () => {
  const predicted: Float64Array = Float64Array.from([0, 0, 0, 3, 0, 0]);
  assert.equal(softCordCellIndex(predicted, 1, 0, 0, 1), 0);
  assert.equal(softCordCellIndex(predicted, 1, 0, 0, 2), -1);
});

test("halves before adding when the endpoints' sum overflows", () => {
  const predicted: Float64Array = Float64Array.from([
    Number.MAX_VALUE,
    0,
    0,
    Number.MAX_VALUE,
    0,
    0,
  ]);
  // MAX_VALUE / 2^1000 = 2^24 - 2^-29, whose floor is 2^24 - 1.
  assert.equal(softCordCellIndex(predicted, 2 ** 1000, 0, 0, 0), 2 ** 24 - 1);
});
