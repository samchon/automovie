import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { gcd } from "./gcd";

describe("gcd", () => {
  test("finds the common divisor of general integers by Euclid's rule", () => {
    assert.equal(gcd(84n, 36n), 12n);
    assert.equal(gcd(17n, 5n), 1n);
  });

  test("uses magnitudes", () => {
    assert.equal(gcd(-84n, 36n), 12n);
    assert.equal(gcd(84n, -36n), 12n);
  });

  test("reads the power of two shared with a power-of-two operand", () => {
    assert.equal(gcd(24n, 64n), 8n);
    assert.equal(gcd(64n, 24n), 8n);
    assert.equal(gcd(48n, 4n), 4n);
  });

  test("returns the other magnitude for a zero operand", () => {
    assert.equal(gcd(0n, 9n), 9n);
    assert.equal(gcd(9n, 0n), 9n);
  });

  test("matches reference Euclid across 53-bit boundaries, Fibonacci worst cases, and multi-limb integers", () => {
    function euclid(x: bigint, y: bigint): bigint {
      let a: bigint = x < 0n ? -x : x;
      let b: bigint = y < 0n ? -y : y;
      while (b !== 0n) {
        const r: bigint = a % b;
        a = b;
        b = r;
      }
      return a;
    }

    // Consecutive Fibonacci numbers force maximum quotient-1 steps in Lehmer's inner loop.
    let fPrev: bigint = 1n;
    let fCurr: bigint = 1n;
    for (let i: number = 0; i < 600; ++i) {
      const next: bigint = fPrev + fCurr;
      fPrev = fCurr;
      fCurr = next;
      if (i === 75 || i === 150 || i === 300 || i === 599) {
        assert.equal(gcd(fCurr, fPrev), 1n);
        assert.equal(gcd(fPrev, fCurr), 1n);
        const factor: bigint = (1n << 80n) + 12345678910111213n;
        assert.equal(gcd(fCurr * factor, fPrev * factor), factor);
      }
    }

    // Deterministic pseudo-random multi-limb pairs across 50..1024 bits.
    let seed: bigint = 0x9e3779b97f4a7c15n;
    const nextBig = (bits: number): bigint => {
      let out: bigint = 0n;
      for (let b: number = 0; b < bits; b += 64) {
        seed = (seed * 6364136223846793005n + 1442695040888963407n) & ((1n << 64n) - 1n);
        out = (out << 64n) | seed;
      }
      return out >> BigInt(Math.max(0, (Math.ceil(bits / 64) * 64) - bits));
    };
    const bitSizes: readonly number[] = [52, 53, 54, 64, 96, 128, 256, 512, 1024];
    for (const bitsA of bitSizes) {
      for (const bitsB of bitSizes) {
        const a: bigint = nextBig(bitsA) | 1n;
        const b: bigint = nextBig(bitsB) | 1n;
        assert.equal(gcd(a, b), euclid(a, b));
        const shared: bigint = (nextBig(48) | 1n) * 3n;
        assert.equal(gcd(a * shared, b * shared), euclid(a * shared, b * shared));
      }
    }
  });
});
