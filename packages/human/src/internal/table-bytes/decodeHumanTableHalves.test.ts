import assert from "node:assert/strict";
import { test } from "vitest";

import { encodeHumanTableHalf } from "../../executable/encodeHumanTableHalf";
import { decodeHumanTableHalves } from "./decodeHumanTableHalves";

/** The finite patterns, all but those whose exponent field is full. */
const FINITE: number = 31 * 1024;

test("every finite half precision pattern keeps its bits", (): void => {
  const bits: Uint16Array = Uint16Array.from(
    { length: 2 * FINITE },
    (_: unknown, i: number): number => (i < FINITE ? i : 32_768 + i - FINITE),
  );
  const values: Float32Array = decodeHumanTableHalves(bits);
  values.forEach((value: number, i: number): void => {
    // Both zeros are the number zero, which is stored without a sign.
    if (value === 0) assert.equal(bits[i]! & 32_767, 0);
    else assert.equal(encodeHumanTableHalf(value), bits[i]);
  });
  for (let i: number = 1; i < FINITE; ++i) {
    assert.ok(values[i]! > values[i - 1]!);
    assert.equal(values[FINITE + i], -values[i]!);
  }
});

test("the patterns IEEE 754 names decode to its numbers", (): void => {
  const named: readonly (readonly [bits: number, value: number])[] = [
    [0x0001, 1 / 16_777_216],
    [0x0400, 1 / 16_384],
    [0x3800, 0.5],
    [0x3c00, 1],
    [0xc000, -2],
    [0x7bff, 65_504],
  ];
  assert.deepEqual(
    Array.from(decodeHumanTableHalves(Uint16Array.from(named, ([bits]) => bits))),
    named.map(([, value]): number => value),
  );
});

test("a number between two patterns takes the nearest and a tie the even one", (): void => {
  const step: number = 1 / 1024;
  assert.equal(encodeHumanTableHalf(1 + 0.49 * step), 0x3c00);
  assert.equal(encodeHumanTableHalf(1 + 0.5 * step), 0x3c00);
  assert.equal(encodeHumanTableHalf(1 + 0.51 * step), 0x3c01);
  assert.equal(encodeHumanTableHalf(1 + 1.5 * step), 0x3c02);
  // The last fraction below two rounds into the next exponent.
  assert.equal(encodeHumanTableHalf(2 - 0.25 * step), 0x4000);
});

test("infinity and not-a-number are refused both ways", (): void => {
  for (const value of [65_520, -65_520, Infinity, Number.NaN])
    assert.throws((): unknown => encodeHumanTableHalf(value), /no finite half/u);
  for (const bits of [0x7c00, 0xfc00, 0x7e00])
    assert.throws(
      (): unknown => decodeHumanTableHalves(Uint16Array.of(bits)),
      /no finite value/u,
    );
});
