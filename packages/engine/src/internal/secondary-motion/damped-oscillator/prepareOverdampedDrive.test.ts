import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareOverdampedDrive } from "./prepareOverdampedDrive";

describe("prepareOverdampedDrive", () => {
  const omega: number = 2;
  const zeta: number = 3;
  const root: number = omega * Math.sqrt(zeta * zeta - 1);
  const slow: number = omega * zeta - root;
  const fast: number = omega * zeta + root;
  const squared: number = omega * omega;
  const read = (driven: boolean, ramped: boolean, t: number): readonly [number, number] => {
    const impulse: number = (Math.exp(-slow * t) - Math.exp(-fast * t)) / (fast - slow);
    return prepareOverdampedDrive(squared, slow)(driven, ramped)(t, slow * t, fast * t, slow * impulse);
  };

  test("returns the unit-step response and its integral on both sides of the series switch", () => {
    for (const t of [0.004, 0.5, 3]) {
      const step: number = (1 - (fast * Math.exp(-slow * t) - slow * Math.exp(-fast * t)) / (fast - slow)) / squared;
      const ramp: number =
        (t - (fast * -Math.expm1(-slow * t) / slow - slow * -Math.expm1(-fast * t) / fast) / (fast - slow)) / squared;
      const [gotStep, gotRamp] = read(true, true, t);
      assert.ok(nclose(gotStep, step, 1e-15), `${t}`);
      assert.ok(nclose(gotRamp, ramp, 1e-15), `${t}`);
    }
  });

  test("starts with t²/2 and t³/6", () => {
    const t: number = 1e-4;
    const [step, ramp] = read(true, true, t);
    assert.ok(nclose(step / ((t * t) / 2), 1, 1e-3));
    assert.ok(nclose(ramp / ((t * t * t) / 6), 1, 1e-3));
  });

  test("skips the ramp without a slope and both terms without a drive", () => {
    assert.equal(read(true, false, 0.004)[1], 0);
    assert.equal(read(true, false, 3)[1], 0);
    assert.deepEqual(read(false, false, 3), [0, 0]);
  });
});
