import { assert, test } from "../../../../../test/src/support/unit";
import { admitQuadrupedPhase } from "./admitQuadrupedPhase";

test("one cell advances the gait clock by seconds over stride period", (): void => {
  assert.deepEqual(
    admitQuadrupedPhase("test", 7 / 8, 1 / 2, 2, 3),
    9 / 8,
    "quarter-cycle advances across a boundary",
  );
  assert.deepEqual(
    admitQuadrupedPhase("test", 2, 1, 1, 3),
    3,
    "whole cell at capacity",
  );
  assert.throws(
    (): unknown =>
    admitQuadrupedPhase("test", 0, 5 / 4, 1, 3),
    (): boolean => true,
    "one decision is permitted per cell",
  );
  assert.throws(
    (): unknown =>
    admitQuadrupedPhase("test", 1, -1 / 4, 1, 3),
    (): boolean => true,
    "negative cell width",
  );
  assert.throws(
    (): unknown =>
    admitQuadrupedPhase("test", 0, 1, Number.MIN_VALUE, 3),
    (): boolean => true,
    "an overflowing quotient",
  );
  assert.throws(
    (): unknown =>
    admitQuadrupedPhase("test", 1, Number.EPSILON / 4, 1, 3),
    (): boolean => true,
    "the phase cannot represent the advance",
  );
  assert.throws(
    (): unknown =>
    admitQuadrupedPhase("test", 3, 1 / 4, 1, 3),
    (): boolean => true,
    "beyond the final decision",
  );
});
