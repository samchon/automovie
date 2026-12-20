import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "vitest";

import { powBinary64 } from "./powBinary64";

describe("powBinary64", (): void => {
  test("satisfies fdlibm / ECMAScript special cases 1 through 19", (): void => {
    // 1. (anything) ** 0 is 1 (including NaN and +-Infinity)
    for (const x of [0, -0, 1, -1, 2.5, -2.5, Infinity, -Infinity, Number.NaN]) {
      assert.ok(Object.is(powBinary64(x, 0), 1), `pow(${x}, +0)`);
      assert.ok(Object.is(powBinary64(x, -0), 1), `pow(${x}, -0)`);
    }
    // 2. (anything) ** 1 is itself
    for (const x of [0, -0, 1, -1, 2.5, -2.5, Infinity, -Infinity]) {
      assert.ok(Object.is(powBinary64(x, 1), x), `pow(${x}, 1)`);
    }
    assert.ok(Number.isNaN(powBinary64(Number.NaN, 1)));
    // 3. (anything) ** NaN is NaN
    for (const x of [0, -0, 1, -1, 2, Infinity, -Infinity, Number.NaN]) {
      assert.ok(Number.isNaN(powBinary64(x, Number.NaN)), `pow(${x}, NaN)`);
    }
    // 4. NaN ** (anything except 0) is NaN
    for (const y of [1, -1, 2, 0.5, -0.5, Infinity, -Infinity]) {
      assert.ok(Number.isNaN(powBinary64(Number.NaN, y)), `pow(NaN, ${y})`);
    }
    // 5-6. +-(|x| > 1) ** +INF is +INF, ** -INF is +0
    for (const x of [1.5, -1.5, 2, -2, 1e100, -1e100]) {
      assert.ok(Object.is(powBinary64(x, Infinity), Infinity));
      assert.ok(Object.is(powBinary64(x, -Infinity), 0));
    }
    // 7-8. +-(|x| < 1) ** +INF is +0, ** -INF is +INF
    for (const x of [0.5, -0.5, 0.9999999, -0.9999999, 1e-100, -1e-100]) {
      assert.ok(Object.is(powBinary64(x, Infinity), 0));
      assert.ok(Object.is(powBinary64(x, -Infinity), Infinity));
    }
    // 9. +-1 ** +-INF is NaN
    for (const x of [1, -1]) {
      for (const y of [Infinity, -Infinity]) {
        assert.ok(Number.isNaN(powBinary64(x, y)), `pow(${x}, ${y})`);
      }
    }
    // 10-14. +-0 ** positive/negative odd/even/non-integer
    for (const y of [0.5, 1, 2, 3, 2.5, Infinity]) {
      assert.ok(Object.is(powBinary64(0, y), 0), `pow(+0, ${y})`);
      assert.ok(Object.is(powBinary64(0, -y), Infinity), `pow(+0, ${-y})`);
    }
    for (const y of [0.5, 2, 2.5, 4, 2 ** 53, Infinity]) {
      assert.ok(Object.is(powBinary64(-0, y), 0), `pow(-0, ${y})`);
      assert.ok(Object.is(powBinary64(-0, -y), Infinity), `pow(-0, ${-y})`);
    }
    for (const y of [1, 3, 5, 2 ** 52 + 1, 2 ** 53 - 1]) {
      assert.ok(Object.is(powBinary64(-0, y), -0), `pow(-0, ${y})`);
      assert.ok(Object.is(powBinary64(-0, -y), -Infinity), `pow(-0, ${-y})`);
    }
    // 15-17. +-INF ** anything
    for (const y of [0.5, 1, 2, 3, 2.5, Infinity]) {
      assert.ok(Object.is(powBinary64(Infinity, y), Infinity));
      assert.ok(Object.is(powBinary64(Infinity, -y), 0));
    }
    assert.ok(Object.is(powBinary64(-Infinity, 3), -Infinity));
    assert.ok(Object.is(powBinary64(-Infinity, 2), Infinity));
    assert.ok(Object.is(powBinary64(-Infinity, 0.5), Infinity));
    assert.ok(Object.is(powBinary64(-Infinity, -3), -0));
    assert.ok(Object.is(powBinary64(-Infinity, -2), 0));
    assert.ok(Object.is(powBinary64(-Infinity, -0.5), 0));
    // 18. (-anything) ** integer = (-1)**integer * (+anything ** integer)
    assert.equal(powBinary64(-2, 3), -8);
    assert.equal(powBinary64(-2, 4), 16);
    assert.equal(powBinary64(-2, -3), -0.125);
    assert.equal(powBinary64(-2, -4), 0.0625);
    assert.equal(powBinary64(-1, 2 ** 53 - 1), -1);
    assert.equal(powBinary64(-1, 2 ** 53), 1);
    // 19. (-anything except 0 and inf) ** (non-integer) is NaN
    for (const x of [-1, -2, -0.5, -1e-300, -1e300]) {
      for (const y of [0.5, -0.5, 1.5, -1.5, 0.8]) {
        assert.ok(Number.isNaN(powBinary64(x, y)), `pow(${x}, ${y})`);
      }
    }
  });

  test("returns exact integers whenever representable and handles subnormal / extreme outputs", (): void => {
    for (let base: number = -12; base <= 12; ++base) {
      let expected: number = 1;
      for (let exp: number = 0; exp <= 15; ++exp) {
        if (Math.abs(expected) <= Number.MAX_SAFE_INTEGER) {
          assert.equal(
            powBinary64(base, exp),
            expected,
            `pow(${base}, ${exp})`,
          );
        }
        expected *= base;
      }
    }
    // Subnormal result path (scalbn): 2 ** -1074 is Number.MIN_VALUE; 2 ** -1075 underflows to +0.
    assert.ok(Object.is(powBinary64(2, -1074), Number.MIN_VALUE));
    assert.ok(Object.is(powBinary64(2, -1075), 0));
    assert.ok(Object.is(powBinary64(-2, -1073), -2 * Number.MIN_VALUE));
    assert.ok(Object.is(powBinary64(0.5, 1074), Number.MIN_VALUE));
    // Overflow & huge |y| near x = 1
    assert.ok(Object.is(powBinary64(2, 1024), Infinity));
    assert.ok(Object.is(powBinary64(-2, 1025), -Infinity));
    assert.ok(Object.is(powBinary64(1 + 2 ** -40, 2 ** 40), Math.E) || Math.abs(powBinary64(1 + 2 ** -40, 2 ** 40) - Math.E) < 1e-11);
    assert.ok(Object.is(powBinary64(1 + 2 ** -52, 2 ** 65), Infinity));
    assert.ok(Object.is(powBinary64(1 - 2 ** -53, 2 ** 65), 0));
    // Subnormal base input
    assert.equal(powBinary64(Number.MIN_VALUE, 1 / 1074), 0.5);
  });

  test("matches x * x for y = 2 and Math.sqrt(x) for y = 0.5 bit for bit on 8192 points", (): void => {
    const count: number = 8192;
    for (let i: number = 0; i < count; ++i) {
      // Span positive and negative values across subnormals, unit interval, and large magnitudes.
      const t: number = (i - count / 2) / (count / 2);
      const x: number = t === 0 ? 0 : t * Math.exp(Math.abs(t) * 20 - 10);
      assert.ok(
        Object.is(powBinary64(x, 2), x * x),
        `y=2 mismatch at i=${i}, x=${x}`,
      );
      const pos: number = Math.abs(x);
      assert.ok(
        Object.is(powBinary64(pos, 0.5), Math.sqrt(pos)),
        `y=0.5 mismatch at i=${i}, x=${pos}`,
      );
    }
    assert.ok(Object.is(powBinary64(-0, 2), 0));
    assert.ok(Object.is(powBinary64(-0, 0.5), 0));
    assert.ok(Object.is(powBinary64(0, 0.5), 0));
  });

  test("produces the host-independent fdlibm digest for arch-walk q ** 0.8 inputs", (): void => {
    // Same chord walk as humanMouthArchWalk / humanMouthArchBeta (2000 steps,
    // central differences at s = lateral / width, q = max(0, (0.5 + s)(0.5 - s))).
    const steps: number = 2000;
    const exponent: number = 0.8;
    const out: DataView = new DataView(new ArrayBuffer(8 * (steps + 1)));
    for (let i: number = 0; i <= steps; ++i) {
      const s: number = (0.5 * i) / steps;
      const q: number = Math.max(0, (0.5 + s) * (0.5 - s));
      out.setFloat64(8 * i, powBinary64(q, exponent), true);
    }
    const digest: string = createHash("sha256")
      .update(new Uint8Array(out.buffer))
      .digest("hex");
    // Exact fdlibm SHA-256 (verified bit-for-bit against Node v22.23.2 native
    // Math.pow and identical on Node v24.18.0 where native pow differs on 187
    // of 2,001 arch-walk points).
    assert.equal(
      digest,
      "45c169c6b1e6ffd4d4e5a07a29683203b1f7913d75ecceadb45086e49bd9d961",
    );
  });
});
