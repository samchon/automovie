import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareOverdamped } from "./prepareOverdamped";

describe("prepareOverdamped", () => {
  const omega: number = 2;
  const zeta: number = 3;
  const root: number = omega * Math.sqrt(zeta * zeta - 1);
  const slow: number = omega * zeta - root;
  const fast: number = omega * zeta + root;
  const prepare = prepareOverdamped(omega, zeta, omega * omega);
  const zero = { x: 0, y: 0, z: 0 };

  test("releases from rest into (f e^−st − s e^−ft)/(f − s)", () => {
    const read = prepare({ value: { x: 1, y: 0, z: 0 }, rate: zero }, zero, zero);
    for (const t of [0.01, 0.3, 4]) {
      const want: number = (fast * Math.exp(-slow * t) - slow * Math.exp(-fast * t)) / (fast - slow);
      const rate: number = ((slow * fast) / (fast - slow)) * (Math.exp(-fast * t) - Math.exp(-slow * t));
      assert.ok(nclose(read(t).value.x, want, 1e-15), `${t}`);
      assert.ok(nclose(read(t).rate.x, rate, 1e-14), `${t}`);
    }
  });

  test("launches with unit rate into (e^−st − e^−ft)/(f − s)", () => {
    const read = prepare({ value: zero, rate: { x: 0, y: 1, z: 0 } }, zero, zero);
    const t: number = 0.8;
    assert.ok(nclose(read(t).value.y, (Math.exp(-slow * t) - Math.exp(-fast * t)) / (fast - slow), 1e-15));
    assert.equal(read(t).value.x, 0);
  });

  test("ramps from rest by the integral of the step response", () => {
    const read = prepare({ value: zero, rate: zero }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
    for (const t of [0.005, 0.6]) {
      const want: number =
        (t - (fast * -Math.expm1(-slow * t) / slow - slow * -Math.expm1(-fast * t) / fast) / (fast - slow)) /
        (omega * omega);
      assert.ok(nclose(read(t).value.z, want, 1e-15), `${t}`);
    }
  });

  test("keeps the slow release where ζω overflows", () => {
    // With ζ ≫ 1 the slow root is ω/(2ζ) and the release rate is −ω/(2ζ).
    const big: number = 1e10;
    const ratio: number = 1e300;
    const read = prepareOverdamped(big, ratio, big * big)({ value: { x: 1, y: 0, z: 0 }, rate: zero }, zero, zero);
    const state = read(1);
    assert.equal(state.value.x, 1);
    assert.ok(nclose(state.rate.x / (-big / (2 * ratio)), 1, 1e-12), `${state.rate.x}`);
  });
});
