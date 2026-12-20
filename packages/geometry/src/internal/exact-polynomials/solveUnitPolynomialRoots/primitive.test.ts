import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { primitive } from "./primitive";

describe("primitive", () => {
  test("keeps signs when reducing multi-limb pseudo-remainders", () => {
    const factor: bigint = (1n << 271n) + 53n;
    const high: bigint = (1n << 120n) + 3n;
    // Consecutive integers share no factor, even when their signs differ.
    assert.deepEqual(
      primitive([0n, -high * factor, (high + 1n) * factor]),
      [0n, -high, high + 1n],
    );
  });

  test("stops reading coefficients at the first coprime prefix", () => {
    const high: bigint = (1n << 120n) + 3n;
    const coefficients: bigint[] = [-high, high + 1n, 5n];
    let reads: number = 0;
    Object.defineProperty(coefficients, 2, {
      get(): bigint {
        ++reads;
        return 5n;
      },
    });
    assert.equal(primitive(coefficients), coefficients);
    assert.equal(reads, 0);
  });

  test("divides by the positive content", () => {
    assert.deepEqual(primitive([2n, 4n, -6n]), [1n, 2n, -3n]);
    assert.deepEqual(primitive([-2n, -4n]), [-1n, -2n]);
  });

  test("returns the input itself when the content is one", () => {
    const polynomial: bigint[] = [3n, 5n];
    assert.equal(primitive(polynomial), polynomial);
  });
});
