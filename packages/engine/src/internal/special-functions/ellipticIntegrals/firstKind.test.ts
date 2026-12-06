import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { firstKind } from "./firstKind";

describe("firstKind", () => {
  test("gives K(0) = π/2 and tabulated K(m) (DLMF 19.2, A&S table 17.1)", () => {
    assert.ok(Math.abs(firstKind(1) - Math.PI / 2) <= 1e-15);
    // K(1/2) = Γ(1/4)² / (4√π).
    assert.ok(Math.abs(firstKind(0.5) - 1.8540746773013719) <= 2e-15);
    assert.ok(Math.abs(firstKind(0.1) - 2.5780921133481733) <= 4e-15);
  });

  test("diverges logarithmically as m approaches 1", () => {
    assert.equal(firstKind(0), Infinity);
    // K ~ log(4 / sqrt(m1)) below the machine epsilon.
    const m1: number = 1e-20;
    assert.ok(Math.abs(firstKind(m1) - Math.log(4 / Math.sqrt(m1))) <= 1e-14);
  });

  test("maps m1 above 1 by the reciprocal-modulus transformation", () => {
    // m1 = 2 is m = -1, and K(-1) = 1.3110287771460600 (DLMF 19.7.5 maps it to K(1/2) / √2).
    assert.ok(Math.abs(firstKind(2) - 1.31102877714606) <= 2e-15);
  });

  test("refuses a negative m1", () => {
    assert.throws(() => firstKind(-1e-3));
  });
});
