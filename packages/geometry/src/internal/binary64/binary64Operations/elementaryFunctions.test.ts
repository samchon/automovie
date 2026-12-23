import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atan2Binary64 } from "./atan2Binary64";
import { atanBinary64 } from "./atanBinary64";
import { cosBinary64 } from "./cosBinary64";
import { expBinary64 } from "./expBinary64";
import { sinBinary64 } from "./sinBinary64";

/** Bits after the point of every exact number below. */
const BITS: bigint = 1300n;
const ONE: bigint = 1n << BITS;

/** A finite number as a whole count of 2^-BITS. */
function exact(x: number): bigint {
  const view: DataView = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, Math.abs(x));
  const bits: bigint = view.getBigUint64(0);
  const exponent: bigint = bits >> 52n;
  const fraction: bigint = (bits & ((1n << 52n) - 1n)) | (exponent ? 1n << 52n : 0n);
  const shift: bigint = BITS + (exponent || 1n) - 1075n;
  const size: bigint = shift < 0n ? fraction >> -shift : fraction << shift;
  return x < 0 ? -size : size;
}

/** Sum the Taylor series of the exponential of an angle or its imaginary part. */
function series(x: bigint, start: bigint, step: bigint, sign: bigint): bigint {
  let term: bigint = start === 0n ? ONE : x;
  let sum: bigint = 0n;
  for (let k: bigint = start; term !== 0n; k += step) {
    sum += term;
    for (let j: bigint = 1n; j <= step; ++j) term = (term * x) / (k + j) >> BITS;
    term *= sign;
  }
  return sum;
}

/** Machin's formula, 16 atan(1/5) - 4 atan(1/239). */
const PI: bigint = [[5n, 16n], [239n, -4n]].reduce((pi: bigint, [n, weight]): bigint => {
  let term: bigint = ONE / n!;
  let sum: bigint = 0n;
  for (let k: bigint = 1n; term !== 0n; k += 2n) {
    sum += term / k;
    term = -term / (n! * n!);
  }
  return pi + weight! * sum;
}, 0n);

/** The error of a result in units of its own last place. */
function units(got: number, wanted: bigint): number {
  const view: DataView = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, Math.abs(got));
  view.setBigUint64(0, view.getBigUint64(0) + 1n);
  const place: bigint = exact(view.getFloat64(0)) - exact(Math.abs(got));
  const error: bigint = exact(got) - wanted;
  return Number((1000n * (error < 0n ? -error : error)) / place) / 1000;
}

/** An angle moved by the exact turn from it to a direction. */
function turned(angle: number, y: number, x: number): bigint {
  const at: bigint = exact(angle);
  const sine: bigint = series(at, 1n, 2n, -1n);
  const cosine: bigint = series(at, 0n, 2n, -1n);
  const across: bigint = exact(y) * cosine - exact(x) * sine;
  return at + (across << BITS) / (exact(x) * cosine + exact(y) * sine);
}

/** Angles of every size, and those next to the zeros of both functions. */
const ANGLES: readonly number[] = [
  ...Array.from({ length: 200 }, (_, i): number => (i - 100) * 0.00793),
  ...Array.from({ length: 200 }, (_, i): number => (i - 100) * 1.37),
  ...Array.from({ length: 100 }, (_, i): number => (i + 1) * (Math.PI / 2)),
  ...Array.from({ length: 100 }, (_, i): number => (i % 2 ? -1.37 : 1.91) * 2 ** (i * 10)),
  6381956970095103 * 2 ** 797,
];

describe("sinBinary64 and cosBinary64", () => {
  test("stay within one unit in the last place of the exact values at every size", (): void => {
    for (const x of ANGLES) {
      const angle: bigint = exact(x) % (2n * PI);
      assert.ok(units(sinBinary64(x), series(angle, 1n, 2n, -1n)) < 1, `sin ${x}`);
      assert.ok(units(cosBinary64(x), series(angle, 0n, 2n, -1n)) < 1, `cos ${x}`);
    }
  });

  test("reduce the angle that lies nearest a multiple of half of pi", (): void => {
    // J.-M. Muller, Elementary Functions, 2nd ed., section 9.3.2: the worst case of
    // binary64, whose cosine is -4.68716592425462761112e-19.
    const hardest: number = 6381956970095103 * 2 ** 797;
    assert.equal(sinBinary64(hardest), 1);
    assert.equal(cosBinary64(hardest), -4.68716592425462761112e-19);
  });

  test("keep the sign of zero and have no value at infinity", (): void => {
    assert.ok(Object.is(sinBinary64(0), 0));
    assert.ok(Object.is(sinBinary64(-0), -0));
    assert.equal(cosBinary64(-0), 1);
    assert.equal(sinBinary64(Number.MIN_VALUE), Number.MIN_VALUE);
    for (const x of [Infinity, -Infinity, NaN]) assert.ok(Number.isNaN(sinBinary64(x)) && Number.isNaN(cosBinary64(x)));
  });
});

describe("expBinary64", () => {
  test("stays within one unit in the last place of the exact values", (): void => {
    for (let i: number = -300; i <= 300; ++i) {
      const x: number = i * 1.1713;
      assert.ok(units(expBinary64(x), series(exact(x), 0n, 1n, 1n)) < 1, `exp ${x}`);
    }
  });

  test("meets its exact values and both ends of its range", (): void => {
    assert.equal(expBinary64(0), 1);
    assert.equal(expBinary64(1), Math.E);
    assert.equal(expBinary64(1e-300), 1);
    assert.ok(expBinary64(709.782712893384) < Infinity);
    assert.equal(expBinary64(709.7827128933841), Infinity);
    assert.equal(expBinary64(-745.1332191019411), Number.MIN_VALUE);
    assert.equal(expBinary64(-745.1332191019412), 0);
    assert.equal(expBinary64(-Infinity), 0);
    assert.equal(expBinary64(Infinity), Infinity);
    assert.ok(Number.isNaN(expBinary64(NaN)));
  });
});

describe("atanBinary64 and atan2Binary64", () => {
  test("stay within one unit in the last place of the exact angle, or two after a quotient", (): void => {
    for (let i: number = -200; i <= 200; ++i) {
      const y: number = i * 0.0171 + 0.001;
      const x: number = ((i * 37) % 101) * 0.0213 + 0.0007;
      const steep: number = y * 2 ** (i / 4 | 0);
      assert.ok(units(atanBinary64(steep), turned(atanBinary64(steep), steep, 1)) < 1, `atan ${steep}`);
      assert.ok(units(atan2Binary64(y, x), turned(atan2Binary64(y, x), y, x)) < 2, `atan2 ${y} ${x}`);
    }
  });

  test("take the quarter from the signs, of zeros and infinities too", (): void => {
    const quarter: number = Math.PI / 4;
    const rows: readonly (readonly [y: number, x: number, angle: number])[] = [
      [1, 1, quarter], [1, -1, 3 * quarter], [-1, -1, -3 * quarter], [-1, 1, -quarter],
      [0, 1, 0], [-0, 1, -0], [0, -1, Math.PI], [-0, -1, -Math.PI], [0, 0, 0], [-0, 0, -0], [0, -0, Math.PI], [-0, -0, -Math.PI],
      [1, 0, Math.PI / 2], [-1, -0, -Math.PI / 2], [1e300, -1e-300, Math.PI / 2], [1e-300, -1e300, Math.PI], [5, Infinity, 0],
      [-5, -Infinity, -Math.PI], [Infinity, -5, Math.PI / 2], [Infinity, Infinity, quarter], [-Infinity, -Infinity, -3 * quarter],
    ];
    for (const [y, x, angle] of rows) assert.ok(Object.is(atan2Binary64(y, x), angle), `${y} ${x} ${atan2Binary64(y, x)}`);
    assert.ok(Object.is(atanBinary64(-0), -0));
    assert.equal(atanBinary64(-Infinity), -Math.PI / 2);
    for (const [y, x] of [[NaN, 1], [1, NaN]] as const) assert.ok(Number.isNaN(atan2Binary64(y, x)));
    assert.ok(Number.isNaN(atanBinary64(NaN)));
  });
});

test("the elementary functions give the bits of fdlibm on every host", (): void => {
  const out: DataView = new DataView(new ArrayBuffer(40 * ANGLES.length));
  for (const [i, x] of ANGLES.entries()) {
    out.setFloat64(40 * i, sinBinary64(x));
    out.setFloat64(40 * i + 8, cosBinary64(x));
    out.setFloat64(40 * i + 16, expBinary64(x % 700));
    out.setFloat64(40 * i + 24, atanBinary64(x));
    out.setFloat64(40 * i + 32, atan2Binary64(x, 300 - i));
  }
  // The digest of the same values from V8's own fdlibm in Node 24.18.
  assert.equal(createHash("sha256").update(new Uint8Array(out.buffer)).digest("hex"), "ce7aafa82425b3d5f865d0e335ac4a80d945aef0cc9db1d3f898b3b29b901551");
});
