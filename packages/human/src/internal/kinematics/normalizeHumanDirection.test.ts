import { assert, test } from "../../../../../test/src/support/unit";
import { normalizeHumanDirection } from "./normalizeHumanDirection";

test("normalizes the anatomical triple without reading later components", () => {
  const direction = [3, -4, -0, 9];
  const measured = normalizeHumanDirection(direction);
  assert.deepEqual(measured, [0.6, -0.8, -0]);
  measured[0] = 12;
  assert.deepEqual(direction, [3, -4, -0, 9]);
});

test("retains the division results for degenerate and overflowing norms", () => {
  assert.deepEqual(normalizeHumanDirection([0, 0, 0]), [NaN, NaN, NaN]);
  assert.deepEqual(
    normalizeHumanDirection([Number.MAX_VALUE, Number.MAX_VALUE, 0]),
    [0, 0, 0],
  );
});
