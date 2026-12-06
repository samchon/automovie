import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IConstructionPortBandJet2 } from "./IConstructionPortBandJet2";
import { constructionPortBandSigma } from "./constructionPortBandSigma";
import { createConstructionPortBandHermite } from "./createConstructionPortBandHermite";
import { createConstructionPortBandWeigh } from "./createConstructionPortBandWeigh";

describe("createConstructionPortBandWeigh", () => {
  // E(x, c) = (x^2, x c, c^2) and its 2-jet in (x, c).
  const G = (x: number, c: number): [number, number, number] => [x * x, x * c, c * c];
  const E = (x: number, c: number): IConstructionPortBandJet2 => ({
    p: G(x, c),
    s: [2 * x, c, 0],
    v: [0, x, 2 * c],
    ss: [2, 0, 0],
    sv: [0, 1, 0],
    vv: [0, 0, 2],
  });
  // F(t, c) = W(t) E(sigma(t), c).
  const F = (t: number, c: number): number[] => {
    const W: number = createConstructionPortBandHermite(t)[0];
    return G(constructionPortBandSigma(t)[0], c).map((x: number): number => W * x);
  };
  const t: number = 0.3;
  const c: number = 0.7;
  const h: number = 1e-4;
  const close = (actual: readonly number[], expected: readonly number[], tolerance: number): void =>
    actual.forEach((x: number, k: number): void => assert.ok(Math.abs(x - expected[k]!) < tolerance, `${k}: ${x} vs ${expected[k]}`));
  const weighed: IConstructionPortBandJet2 = createConstructionPortBandWeigh(E(constructionPortBandSigma(t)[0], c), t, 1);

  test("weighs the value and the transverse derivatives by W", () => {
    close(weighed.p, F(t, c), 1e-15);
    close(weighed.v, F(t, c + h).map((x: number, k: number): number => (x - F(t, c - h)[k]!) / (2 * h)), 1e-7);
    close(weighed.vv, F(t, c + h).map((x: number, k: number): number => (x - 2 * F(t, c)[k]! + F(t, c - h)[k]!) / (h * h)), 1e-5);
  });

  test("differentiates in the share by the chain rule through W and sigma", () => {
    close(weighed.s, F(t + h, c).map((x: number, k: number): number => (x - F(t - h, c)[k]!) / (2 * h)), 1e-7);
    close(weighed.ss, F(t + h, c).map((x: number, k: number): number => (x - 2 * F(t, c)[k]! + F(t - h, c)[k]!) / (h * h)), 1e-5);
    const mixed: number[] = F(t + h, c + h).map(
      (x: number, k: number): number => (x - F(t + h, c - h)[k]! - F(t - h, c + h)[k]! + F(t - h, c - h)[k]!) / (4 * h * h),
    );
    close(weighed.sv, mixed, 1e-6);
  });

  test("reverses the odd share derivatives with the sign", () => {
    const reversed: IConstructionPortBandJet2 = createConstructionPortBandWeigh(E(constructionPortBandSigma(t)[0], c), t, -1);
    assert.deepEqual(reversed.s, weighed.s.map((x: number): number => -x));
    assert.deepEqual(reversed.sv, weighed.sv.map((x: number): number => -x));
    assert.deepEqual(reversed.ss, weighed.ss);
  });
});
