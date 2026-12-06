import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBendEnclosureExcess } from "./prepareHumanBendEnclosureExcess";

test("bounds reserved-range excess using the nearest turn of a fitted interval", (): void => {
  const excess = prepareHumanBendEnclosureExcess(-20, 20);
  assert.equal(excess([345, 350]), 0);
  assert.equal(excess([390, 400]), 10);
  assert.equal(excess([320, 330]), 10);
  assert.equal(excess([21, 22]), 1);
});

test("finds no excess for an interval of a full turn", (): void => {
  assert.equal(prepareHumanBendEnclosureExcess(-20, 20)([30, 390]), 0);
});

test("reads the same excess for every full-turn shift of the interval", (): void => {
  const excess = prepareHumanBendEnclosureExcess(100, 140);
  for (const k of [-2, -1, 0, 1, 2])
    assert.equal(excess([150 + 360 * k, 170 + 360 * k]), 10, String(k));
});
