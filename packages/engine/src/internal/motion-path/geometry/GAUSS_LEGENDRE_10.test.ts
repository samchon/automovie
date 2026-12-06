import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { GAUSS_LEGENDRE_10 } from "./GAUSS_LEGENDRE_10";

describe("GAUSS_LEGENDRE_10", () => {
  test("integrates every monomial through degree 19 exactly on [-1, 1]", () => {
    assert.equal(GAUSS_LEGENDRE_10.length, 10);
    for (let power = 0; power <= 19; ++power) {
      const sum = GAUSS_LEGENDRE_10.reduce((total, [x, w]) => total + w * x ** power, 0);
      assert.ok(nclose(sum, power % 2 === 0 ? 2 / (power + 1) : 0, 1e-14), `x^${power}: ${sum}`);
    }
  });

  test("lists symmetric nodes in ascending order", () => {
    GAUSS_LEGENDRE_10.forEach(([x, w], i) => {
      const [mirror, weight] = GAUSS_LEGENDRE_10[9 - i]!;
      assert.equal(x, -mirror);
      assert.equal(w, weight);
      if (i > 0) assert.ok(x > GAUSS_LEGENDRE_10[i - 1]![0]);
    });
  });
});
