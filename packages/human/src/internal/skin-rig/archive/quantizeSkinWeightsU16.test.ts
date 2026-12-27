import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { quantizeSkinWeightRowU16 } from "./quantizeSkinWeightRowU16";
import { quantizeSkinWeightsU16 } from "./quantizeSkinWeightsU16";

describe("quantizeSkinWeightsU16", (): void => {
  test("assigns the three remaining units of four equal shares in slot order", () => {
    const values = quantizeSkinWeightsU16([0.25, 0.25, 0.25, 0.25], 4);
    assert.deepEqual(Array.from(values, (v) => Math.round(v * 65535)), [16384, 16384, 16384, 16383]);
  });

  test("preserves exact integer partition of unity on 4-slot and 8-slot rows", (): void => {
    const rows: readonly { stride: number; input: readonly number[] }[] = [
      { stride: 4, input: [1 / 3, 1 / 3, 1 / 3, 0] },
      { stride: 4, input: [0.25, 0.25, 0.25, 0.25] },
      { stride: 4, input: [0, 0, 0, 0] },
      {
        stride: 8,
        input: [0.13, 0.17, 0.11, 0.09, 0.19, 0.07, 0.14, 0.1],
      },
      {
        stride: 8,
        input: [
          1 / 7,
          1 / 7,
          1 / 7,
          1 / 7,
          1 / 7,
          1 / 7,
          1 / 7,
          0,
        ],
      },
    ];
    for (const { stride, input } of rows) {
      const out: Float32Array = quantizeSkinWeightsU16(input, stride);
      assert.equal(out.length, input.length);
      const inputSum: number = input.reduce((a: number, b: number): number => a + b, 0);
      let qSum: number = 0;
      let fSum: number = 0;
      for (let k: number = 0; k < stride; ++k) {
        const w: number = out[k]!;
        const q: number = Math.round(w * 65535);
        assert.equal(Math.fround(q / 65535), w);
        qSum += q;
        fSum += w;
        if (inputSum > 0)
          assert.ok(
            Math.abs(w - input[k]! / inputSum) <= 1 / 65535 + 1e-7,
            `slot ${k} drifted by ${Math.abs(w - input[k]! / inputSum)}`,
          );
      }
      if (inputSum === 0) {
        assert.equal(qSum, 0);
      } else {
        assert.equal(qSum, 65535);
        assert.ok(Math.abs(fSum - 1) < 1e-6);
      }
    }
  });

  test("quantizeSkinWeightRowU16 quantizes in place, preserves descending order and matches batch output", (): void => {
    const cases: readonly { stride: number; rows: readonly number[] }[] = [
      {
        stride: 4,
        rows: [
          0.5, 0.5, 0, 0,
          1 / 3, 1 / 3, 1 / 3, 0,
          0.3, 0.3, 0.3, 0,
          0, 0, 0, 0,
        ],
      },
      {
        stride: 8,
        rows: [
          0.31, 0.23, 0.17, 0.11, 0.07, 0.05, 0.04, 0.02,
          1 / 7, 1 / 7, 1 / 7, 1 / 7, 1 / 7, 1 / 7, 1 / 7, 0,
          0.4, 0.25, 0.2, 0.15, 0, 0, 0, 0,
        ],
      },
    ];
    for (const { stride, rows } of cases) {
      const batch: Float32Array = quantizeSkinWeightsU16(rows, stride);
      const inPlace: number[] = rows.slice();
      for (let base: number = 0; base < inPlace.length; base += stride)
        quantizeSkinWeightRowU16(inPlace, inPlace, base, stride);
      for (let i: number = 0; i < inPlace.length; ++i)
        assert.equal(Object.is(inPlace[i], batch[i]), true);
      // Descending input rows remain non-increasing after U16 apportionment.
      for (let base: number = 0; base < inPlace.length; base += stride)
        for (let k: number = 1; k < stride; ++k)
          assert.ok(inPlace[base + k]! <= inPlace[base + k - 1]!);
      // Re-quantizing an already quantized row is bit-identical.
      const second: number[] = inPlace.slice();
      for (let base: number = 0; base < second.length; base += stride)
        quantizeSkinWeightRowU16(second, second, base, stride);
      for (let i: number = 0; i < second.length; ++i)
        assert.equal(Object.is(second[i], inPlace[i]), true);
    }
  });
});
