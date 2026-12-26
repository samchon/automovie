import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { adjacentFloat64 } from "./adjacentFloat64";
import { cbrtBinary64 } from "./cbrtBinary64";
import { ceilLog2Binary64 } from "./ceilLog2Binary64";
import { powerOfTwo } from "./powerOfTwo";

describe("cbrtBinary64 and ceilLog2Binary64", () => {
  test("cbrtBinary64 preserves signs, signed zero, subnormals, extremes, and cube round-trips", () => {
    assert.ok(Object.is(cbrtBinary64(0), 0));
    assert.ok(Object.is(cbrtBinary64(-0), -0));
    assert.ok(Number.isNaN(cbrtBinary64(NaN)));
    assert.equal(cbrtBinary64(Infinity), Infinity);
    assert.equal(cbrtBinary64(-Infinity), -Infinity);

    for (const y of [-1e100, -100, -3, -2, -1, -0.5, -1e-100, 1e-100, 0.5, 1, 2, 3, 100, 1e100]) {
      const cube: number = y * y * y;
      const got: number = cbrtBinary64(cube);
      assert.ok(
        Math.abs(got - y) <= 4 * Number.EPSILON * Math.abs(y),
        `cbrt(${cube}) = ${got}, expected ${y}`,
      );
    }
    // Subnormal and MAX_VALUE inputs stay accurate and finite.
    const sub: number = powerOfTwo(-1000) * powerOfTwo(-50);
    assert.ok(Math.abs(cbrtBinary64(sub) - powerOfTwo(-350)) <= 4 * Number.EPSILON * powerOfTwo(-350));
    const minRoot: number = cbrtBinary64(Number.MIN_VALUE);
    assert.ok(Math.abs(minRoot - powerOfTwo(-358)) <= 4 * Number.EPSILON * powerOfTwo(-358));
    const negMinRoot: number = cbrtBinary64(-Number.MIN_VALUE);
    assert.equal(negMinRoot, -minRoot);
    const maxRoot: number = cbrtBinary64(Number.MAX_VALUE);
    assert.ok(Number.isFinite(maxRoot) && maxRoot > 0);
    const halfMax: number = maxRoot * 0.5;
    assert.ok(Math.abs(halfMax * halfMax * halfMax - Number.MAX_VALUE * 0.125) <= 16 * Number.EPSILON * (Number.MAX_VALUE * 0.125));
  });

  test("ceilLog2Binary64 is exact on powers of two, both adjacent binary64 neighbours, and subnormals", () => {
    assert.equal(ceilLog2Binary64(0), -Infinity);
    assert.equal(ceilLog2Binary64(Infinity), Infinity);
    assert.ok(Number.isNaN(ceilLog2Binary64(-1)));
    assert.ok(Number.isNaN(ceilLog2Binary64(NaN)));

    for (const exp of [-1022, -500, -1, 0, 1, 10, 52, 500, 1023]) {
      const p: number = powerOfTwo(exp);
      assert.equal(ceilLog2Binary64(p), exp, `exact 2^${exp}`);
      const below: number = adjacentFloat64(p, false);
      assert.equal(ceilLog2Binary64(below), exp, `below 2^${exp}`);
      const above: number = adjacentFloat64(p, true);
      if (Number.isFinite(above)) {
        assert.equal(ceilLog2Binary64(above), exp + 1, `above 2^${exp}`);
      }
    }
    // Subnormals: 2^-1074, 2*2^-1074, 3*2^-1074, and largest subnormal.
    assert.equal(ceilLog2Binary64(Number.MIN_VALUE), -1074);
    assert.equal(ceilLog2Binary64(2 * Number.MIN_VALUE), -1073);
    assert.equal(ceilLog2Binary64(3 * Number.MIN_VALUE), -1072);
    assert.equal(ceilLog2Binary64(adjacentFloat64(powerOfTwo(-1022), false)), -1022);
    assert.equal(ceilLog2Binary64(Number.MAX_VALUE), 1024);
  });
});
