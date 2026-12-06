import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidZipWrap } from "./solidZipWrap";

describe("solidZipWrap", () => {
  test("reduces a step to the nearest turn in [-pi, pi)", () => {
    assert(Math.abs(solidZipWrap((3 * Math.PI) / 2) + Math.PI / 2) < 1e-15);
    assert(Math.abs(solidZipWrap((-3 * Math.PI) / 2) - Math.PI / 2) < 1e-15);
    assert.equal(solidZipWrap(0.5), 0.5);
    assert(Math.abs(solidZipWrap(4 * Math.PI + 0.25) - 0.25) < 1e-14);
    // The half turn lands on the closed end -pi from either side.
    assert.equal(solidZipWrap(Math.PI), -Math.PI);
    assert.equal(solidZipWrap(-Math.PI), -Math.PI);
  });
});
