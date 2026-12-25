import { bitLength } from "./bitLength";

/**
 * Return the greatest common divisor of two integers' magnitudes.
 *
 * Takes a shortcut when either is a power of two, as binary64 denominators are.
 * Uses Lehmer's GCD (Knuth, TAOCP Vol. 2, §4.5.2, Algorithm L; CPython
 * `Objects/longobject.c` `_PyLong_GCD`) above 53 bits and native binary64
 * Euclidean steps once both operands fit in safe integers.
 *
 * @reference [CPython](https://github.com/python/cpython): Lehmer's algorithm
 */
export function gcd(a: bigint, b: bigint): bigint {
  if (a < 0n) a = -a;
  if (b < 0n) b = -b;
  if (a === 0n || a === b) return b;
  if (b === 0n) return a;
  if (a === 1n || b === 1n) return 1n;
  // Fast native binary64 Euclidean path whenever both operands fit in 53 bits.
  if (a <= MAX_SAFE_BIGINT && b <= MAX_SAFE_BIGINT) {
    let na: number = Number(a);
    let nb: number = Number(b);
    while (nb !== 0) {
      const r: number = na % nb;
      na = nb;
      nb = r;
    }
    return BigInt(na);
  }
  // A binary64 denominator is a power of two. Skip the power-of-two test when
  // odd to avoid allocating (n - 1n) and (n & (n - 1n)) on large odd BigInts.
  if ((b & 1n) === 0n && (b & (b - 1n)) === 0n) {
    const lowBit: bigint = a & -a;
    return lowBit < b ? lowBit : b;
  }
  if ((a & 1n) === 0n && (a & (a - 1n)) === 0n) {
    const lowBit: bigint = b & -b;
    return lowBit < a ? lowBit : a;
  }
  if (a < b) {
    const swap: bigint = a;
    a = b;
    b = swap;
  }
  while (b > MAX_SAFE_BIGINT) {
    const shift: number = bitLength(a) - 50;
    let u: number = Number(a >> BigInt(shift));
    let v: number = Number(b >> BigInt(shift));
    let coA: number = 1;
    let coB: number = 0;
    let coC: number = 0;
    let coD: number = 1;
    while (true) {
      const denom1: number = v + coC;
      const denom2: number = v + coD;
      if (denom1 <= 0 || denom2 <= 0) break;
      const q1: number = Math.floor((u + coA) / denom1);
      const q2: number = Math.floor((u + coB) / denom2);
      if (q1 !== q2) break;
      const nextA: number = coA - q1 * coC;
      coA = coC;
      coC = nextA;
      const nextB: number = coB - q1 * coD;
      coB = coD;
      coD = nextB;
      const nextU: number = u - q1 * v;
      u = v;
      v = nextU;
    }
    if (coB === 0) {
      const r: bigint = a % b;
      a = b;
      b = r;
    } else {
      const nextA: bigint = BigInt(coA) * a + BigInt(coB) * b;
      const nextB: bigint = BigInt(coC) * a + BigInt(coD) * b;
      a = nextA;
      b = nextB;
    }
  }
  if (b === 0n) return a;
  if (b === 1n) return 1n;
  if (a > MAX_SAFE_BIGINT) {
    const r: bigint = a % b;
    a = b;
    b = r;
  }
  let na: number = Number(a);
  let nb: number = Number(b);
  while (nb !== 0) {
    const r: number = na % nb;
    na = nb;
    nb = r;
  }
  return BigInt(na);
}

const MAX_SAFE_BIGINT: bigint = 0x1fffffffffffffn;
