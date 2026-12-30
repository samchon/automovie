import assert from "node:assert/strict";
import { test } from "vitest";

import { scanGrainNoise } from "./scanGrainNoise";

test("grain scans blend each lattice line once in either direction", (): void => {
  const cells: number = 5;
  const values: Float32Array = Float32Array.from(
    { length: cells * cells },
    (_: unknown, i: number): number => ((i * 7) % 19 - 9) / 32,
  );
  for (const size of [16, 32]) {
    const prepare = scanGrainNoise(cells, size);
    for (const transpose of [false, true]) {
      let reads: number = 0;
      const points: Float32Array = new Proxy(values, {
        get(target, key): number {
          ++reads;
          return target[Number(key)]!;
        },
      });
      const scan = prepare(points, transpose);
      for (let line: number = 0; line < size; ++line) {
        const pixels: Float64Array = scan(line);
        for (let i: number = 0; i < size; ++i) {
          const u: number = (transpose ? line : i) * cells / size;
          const v: number = (transpose ? i : line) * cells / size;
          // Sum the four basis functions directly on a dyadic grid.
          let expected: number = 0;
          for (const y of [Math.floor(v), Math.floor(v) + 1])
            for (const x of [Math.floor(u), Math.floor(u) + 1]) {
              const a: number = 1 - Math.abs(x - u);
              const b: number = 1 - Math.abs(y - v);
              expected += values[(y % cells) * cells + x % cells]! *
                a * a * (3 - 2 * a) * b * b * (3 - 2 * b);
            }
          assert.equal(pixels[i], expected);
        }
      }
      // Each blend reads two sites. The last row wraps to the first.
      assert.ok(reads <= 2 * size * (cells + (transpose ? 0 : 1)), String(reads));
      assert.deepEqual(scan(0).slice(), prepare(values, transpose)(0));
    }
  }
});
