import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { encloseRoot } from "./encloseRoot";

describe("encloseRoot", () => {
  test("returns an exact end that is already the root", () => {
    assert.deepEqual(encloseRoot(1, 2, (t) => Math.sign(t - 1)), { start: 1, end: 1 });
    assert.deepEqual(encloseRoot(1, 2, (t) => Math.sign(t - 2)), { start: 2, end: 2 });
  });

  test("returns a representable root found on the grid", () => {
    const found = encloseRoot(0, 4, (t) => Math.sign(t - 1.5));
    assert.deepEqual(found, { start: 1.5, end: 1.5 });
  });

  test("encloses an irrational root between adjacent binary64 times", () => {
    const found = encloseRoot(1, 2, (t) => Math.sign(t * t - 2));
    assert.ok(found.start < Math.SQRT2 + 1e-15 && found.end > Math.SQRT2 - 1e-15);
    assert.ok(found.start * found.start < 2 && found.end * found.end > 2);
    assert.equal(found.end, found.start + Number.EPSILON);
  });
});
