import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareUnitSign } from "./prepareUnitSign";

describe("prepareUnitSign", () => {
  test("reuses the bound for shuffled probes and resolves cancellation exactly", () => {
    const scale: bigint = 1n << 2048n;
    let reads: number = 0;
    const coefficients: bigint[] = [-scale + 1n, scale << 1n];
    Object.defineProperty(coefficients, 0, {
      get(): bigint {
        ++reads;
        return -scale + 1n;
      },
    });
    const sign: (t: number) => number = prepareUnitSign(coefficients);
    const opposite: (t: number) => number = prepareUnitSign([
      -scale - 1n,
      scale << 1n,
    ]);
    const prepared: number = reads;
    assert.equal(sign(0.75), 1);
    assert.equal(opposite(0.5), -1);
    assert.equal(sign(0.25), -1);
    assert.equal(sign(0.75), 1);
    assert.equal(reads, prepared);
    assert.equal(sign(0.5), 1);
    assert.equal(reads, prepared + 1);
    assert.equal(sign(0.25), -1);
    assert.equal(reads, prepared + 1);
  });

  test("distinguishes a subnormal root from both adjacent times", () => {
    const sign: (t: number) => number = prepareUnitSign([-1n, 1n << 1074n]);
    assert.equal(sign(0), -1);
    assert.equal(sign(Number.MIN_VALUE), 0);
    assert.equal(sign(2 * Number.MIN_VALUE), 1);
  });
});
