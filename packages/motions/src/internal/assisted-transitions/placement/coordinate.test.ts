import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { coordinate } from "./coordinate";

test("weighs a coordinate by its inverse squared span and steps it by the span times the cube root of epsilon", () => {
  const at = coordinate(0.2, -0.5, 1.5, 2);
  assert.deepEqual([at.start, at.min, at.max, at.span], [0.2, -0.5, 1.5, 2]);
  assert.equal(at.weight, 0.25);
  assert.equal(at.step, 2 * Number.EPSILON ** (1 / 3));
});

test("weighs and steps a coordinate of no span at zero", () => {
  const fixed = coordinate(1, 1, 1, 0);
  assert.equal(fixed.weight, 0);
  assert.equal(fixed.step, 0);
});
