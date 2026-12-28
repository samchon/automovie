import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nclose } from "../../assertions/nclose.ts";
import { nrows } from "../../assertions/nrows.ts";
import { vclose } from "../../assertions/vclose.ts";
import { isWithinTolerance } from "./isWithinTolerance.ts";

describe("isWithinTolerance", (): void => {
  test("compares finite scalars against finite non-negative tolerances", (): void => {
    assert.equal(isWithinTolerance(1, 1, 0), true);
    assert.equal(isWithinTolerance(1, 1.001, 0.002), true);
    assert.equal(isWithinTolerance(1, 1.003, 0.002), false);
    assert.equal(isWithinTolerance(Number.NaN, 1, 0.002), false);
    assert.equal(isWithinTolerance(Infinity, 0, 1e6), false);
  });

  test("rejects non-finite and negative tolerances across scalar, vector, and row checks", (): void => {
    for (const eps of [Infinity, -Infinity, Number.NaN, -1e-12, -1]) {
      assert.equal(isWithinTolerance(Infinity, 0, eps), false, String(eps));
      assert.equal(isWithinTolerance(1, 1, eps), false, String(eps));
      assert.equal(nclose(Infinity, 0, eps), false, String(eps));
      assert.equal(
        vclose({ x: Infinity, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, eps),
        false,
        String(eps),
      );
      assert.equal(nrows([[Infinity]], [[0]], eps), false, String(eps));
    }
  });
});
