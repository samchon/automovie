import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareResponse } from "./prepareResponse";

describe("prepareResponse", () => {
  test("gives e^−ζωt cos(ω_d t) and e^−ζωt sin(ω_d t)/ω_d below critical damping", () => {
    const omega: number = 3;
    const zeta: number = 0.2;
    const damped: number = omega * Math.sqrt(1 - zeta * zeta);
    const response = prepareResponse(omega, zeta, zeta * omega);
    for (const t of [0, 0.4, 2.5]) {
      const { c, s } = response(t);
      const envelope: number = Math.exp(-zeta * omega * t);
      assert.ok(nclose(c, envelope * Math.cos(damped * t), 1e-15));
      assert.ok(nclose(s, (envelope * Math.sin(damped * t)) / damped, 1e-15));
    }
  });

  test("gives e^−ωt and t·e^−ωt at critical damping", () => {
    const response = prepareResponse(2, 1, 2);
    const { c, s } = response(0.75);
    assert.ok(nclose(c, Math.exp(-1.5), 1e-16));
    assert.ok(nclose(s, 0.75 * Math.exp(-1.5), 1e-16));
  });

  test("starts the sine basis with unit slope", () => {
    const response = prepareResponse(5, 0.5, 2.5);
    const h: number = 1e-6;
    assert.deepEqual(response(0), { c: 1, s: 0 });
    assert.ok(nclose(response(h).s / h, 1, 1e-5));
  });
});
