import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareWound } from "./prepareWound";

describe("prepareWound", () => {
  const big: number = 0.5;
  const q: number = Math.sqrt(1 - big * big);
  const wound: (phase: number) => number = prepareWound(big, q);

  test("reads atan(P + Q tan φ) on the principal branch", () => {
    for (const phase of [-1.2, 0, 0.4, 1.5])
      assert.ok(nclose(wound(phase), Math.atan(big + q * Math.tan(phase)), 1e-15));
  });

  test("stays continuous where tan φ passes its pole and gains π per turn of φ", () => {
    for (const pole of [Math.PI / 2, (3 * Math.PI) / 2, -Math.PI / 2]) {
      assert.ok(nclose(wound(pole - 1e-9), wound(pole + 1e-9), 1e-6));
    }
    assert.ok(nclose(wound(0.4 + Math.PI) - wound(0.4), Math.PI, 1e-14));
  });
});
