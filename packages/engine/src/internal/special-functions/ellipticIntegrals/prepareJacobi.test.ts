import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { firstKind } from "./firstKind";
import { prepareJacobi } from "./prepareJacobi";

describe("prepareJacobi", () => {
  test("keeps sn² + cn² = 1 and dn² + m sn² = 1 on every branch", () => {
    for (const m of [0, 1e-12, 0.3, 0.75, 0.99999999999]) {
      const jacobi = prepareJacobi(m);
      for (const u of [-2, -0.4, 0, 0.7, 1.9]) {
        const { sn, cn, dn } = jacobi(u);
        assert.ok(Math.abs(sn * sn + cn * cn - 1) <= 1e-12, `m ${m} u ${u}`);
        assert.ok(Math.abs(dn * dn + m * sn * sn - 1) <= 1e-12, `m ${m} u ${u}`);
      }
    }
  });

  test("reaches sn = 1 and cn = 0 at the quarter period K(m)", () => {
    const m: number = 0.6;
    const { sn, cn, phi } = prepareJacobi(m)(firstKind(1 - m));
    assert.ok(Math.abs(sn - 1) <= 1e-14 && Math.abs(cn) <= 1e-7 && Math.abs(phi - Math.PI / 2) <= 1e-7);
  });

  test("degenerates to the circular and hyperbolic functions at m = 0 and m = 1", () => {
    assert.ok(Math.abs(prepareJacobi(0)(0.8).sn - Math.sin(0.8)) <= 1e-16);
    const near: { sn: number; dn: number } = prepareJacobi(1)(0.8);
    assert.ok(Math.abs(near.sn - Math.tanh(0.8)) <= 1e-15);
    assert.ok(Math.abs(near.dn - 1 / Math.cosh(0.8)) <= 1e-15);
  });

  test("refuses a parameter outside 0 to 1", () => {
    assert.throws(() => prepareJacobi(-0.1));
    assert.throws(() => prepareJacobi(1.1));
  });
});
