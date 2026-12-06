import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { angleBetween } from "./angleBetween";

describe("angleBetween", () => {
  test("measures signed quarter and half turns from the first direction", () => {
    assert.ok(nclose(angleBetween(1, 0, 0, 1), Math.PI / 2, 1e-15));
    assert.ok(nclose(angleBetween(1, 0, 0, -1), -Math.PI / 2, 1e-15));
    assert.equal(angleBetween(1, 0, -1, 0), Math.PI);
    assert.equal(angleBetween(0, 2, 0, 5), 0);
  });

  test("ignores the lengths of both directions", () => {
    const unit: number = angleBetween(Math.cos(0.3), Math.sin(0.3), Math.cos(1.1), Math.sin(1.1));
    assert.ok(nclose(unit, 0.8, 1e-15));
    assert.ok(nclose(angleBetween(7 * Math.cos(0.3), 7 * Math.sin(0.3), 0.01 * Math.cos(1.1), 0.01 * Math.sin(1.1)), unit, 1e-15));
  });
});
