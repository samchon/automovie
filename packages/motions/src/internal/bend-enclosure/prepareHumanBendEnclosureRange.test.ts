import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBendEnclosureAt } from "./prepareHumanBendEnclosureAt";
import { prepareHumanBendEnclosureRange } from "./prepareHumanBendEnclosureRange";

test("reads a constant sinusoid as its constant", (): void => {
  assert.deepEqual(prepareHumanBendEnclosureRange({ a: 0.3, b: 0, c: 0 })(-40, 250), [0.3, 0.3]);
});

test("takes the crest and the trough where the interval passes them, the ends elsewhere", (): void => {
  // sin θ crests at 90° and troughs at 270°.
  const range = prepareHumanBendEnclosureRange({ a: 0, b: 0, c: 1 });
  const at = prepareHumanBendEnclosureAt({ a: 0, b: 0, c: 1 });
  const [low, high] = range(0, 180);
  assert.equal(low, Math.min(at(0), at(180)));
  assert.equal(high, 1);
  assert.deepEqual(range(180, 360), [-1, Math.max(at(180), at(360))]);
  assert.deepEqual(range(10, 20), [at(10), at(20)]);
  assert.deepEqual(range(-100, 100), [-1, 1]);
});

test("bounds every sampled value of a shifted, tilted sinusoid and touches the extremes it reaches", (): void => {
  const sinusoid = { a: 0.2, b: -0.5, c: 0.7 };
  const at = prepareHumanBendEnclosureAt(sinusoid);
  const [low, high] = prepareHumanBendEnclosureRange(sinusoid)(-75, 210);
  let least: number = Infinity;
  let most: number = -Infinity;
  for (let angle: number = -75; angle <= 210; angle += 0.25) {
    const value: number = at(angle);
    assert.ok(value >= low && value <= high, `${angle}°`);
    least = Math.min(least, value);
    most = Math.max(most, value);
  }
  assert.ok(least - low < 1e-5 && high - most < 1e-5);
});
