import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_BEND_ENCLOSURE_SLACK } from "./HUMAN_BEND_ENCLOSURE_SLACK";
import { prepareHumanBendEnclosureOuter } from "./prepareHumanBendEnclosureOuter";

test("reads a constant vector's angle, signed by the turn and ordered", (): void => {
  const y = { a: 1, b: 0, c: 0 };
  const x = { a: 0, b: 0, c: 0 };
  for (const turn of [-1, 1]) {
    const [low, high] = prepareHumanBendEnclosureOuter(y, x, turn)(-120, 120)!;
    assert.ok(low <= high);
    assert.ok(Math.abs(low - (turn * 90 - HUMAN_BEND_ENCLOSURE_SLACK)) < 1e-12);
    assert.ok(Math.abs(high - (turn * 90 + HUMAN_BEND_ENCLOSURE_SLACK)) < 1e-12);
  }
});

test("contains every sampled angle of a moving vector", (): void => {
  // The vector (1, sin θ) turns through atan2(sin θ, 1).
  const y = { a: 0, b: 0, c: 1 };
  const x = { a: 1, b: 0, c: 0 };
  const [low, high] = prepareHumanBendEnclosureOuter(y, x, 1)(-20, 30)!;
  for (let angle: number = -20; angle <= 30; angle += 0.5) {
    const turned: number =
      (Math.atan2(Math.sin((angle * Math.PI) / 180), 1) * 180) / Math.PI;
    assert.ok(turned >= low && turned <= high, `${angle}°`);
  }
});

test("refuses a vector that may come within the floor of the origin", (): void => {
  const zero = { a: 0, b: 0, c: 0 };
  assert.equal(prepareHumanBendEnclosureOuter(zero, zero, 1)(20, 40), null);
  // The vector (0.5, sin θ) over a whole turn is bounded away from zero only
  // by 0.5 less the turn's travel, which the bound cannot certify.
  assert.equal(
    prepareHumanBendEnclosureOuter({ a: 0, b: 0, c: 1 }, { a: 0.5, b: 0, c: 0 }, 1)(-180, 180),
    null,
  );
});
