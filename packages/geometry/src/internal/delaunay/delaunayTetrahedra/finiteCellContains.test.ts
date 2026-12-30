import assert from "node:assert/strict";
import { test } from "vitest";

import { finiteCellContains } from "./finiteCellContains";
import { writeSphereBound } from "./writeSphereBound";

test("the sphere filter skips distant queries across scales and translations", () => {
  for (const count of [32, 64])
    for (const [offset, scale] of [[0, 1e-40], [0, 1], [1e12, 1], [0, 1e40]] as const) {
      const x = new Float64Array([offset, offset + scale, offset, offset]);
      const y = new Float64Array([0, 0, scale, 0]);
      const z = new Float64Array([0, 0, 0, scale]);
      const bounds = new Float64Array(4);
      writeSphereBound(bounds, x, y, z, 0, 0, 1, 2, 3);
      let reads: number = 0;
      const measured: number[] = Array.from(x);
      Object.defineProperty(measured, 0, {
        get(): number { ++reads; return offset; },
      });
      const query = (i: number): boolean => finiteCellContains(
        bounds, 0, measured, y, z, 0, 1, 2, 3,
        offset + i * scale, 0, 0,
      );
      const filtered: boolean[] = [];
      for (let i: number = 1; i <= count; ++i) filtered.push(query(i));
      assert.ok(filtered.every((value: boolean) => !value));
      assert.equal(query(0.5), true);
      assert.ok(reads <= 2, `exact queries: ${reads} at ${offset} + ${scale}`);
      reads = 0;
      bounds[3] = Infinity;
      for (let i: number = 1; i <= count; ++i) assert.equal(query(i), filtered[i - 1]);
      assert.equal(query(0.5), true);
      assert.equal(reads, count + 1);
    }
});

test("slivers and extreme scales retain exact sphere decisions at the boundary", () => {
  for (const height of [1e-12, 1e-6, 1.01e-6, 1e-4, 1]) {
    for (const scale of [1e-100, 1, 1e100]) {
      const x = new Float64Array([0, scale, 0, 0]);
      const y = new Float64Array([0, 0, scale, 0]);
      const z = new Float64Array([0, 0, 0, scale * height]);
      const bounds = new Float64Array(4);
      writeSphereBound(bounds, x, y, z, 0, 0, 1, 2, 3);
      for (const factor of [1 - Number.EPSILON, 1, 1 + Number.EPSILON])
        assert.equal(finiteCellContains(
          bounds, 0, x, y, z, 0, 1, 2, 3, scale * factor, 0, 0,
        ), factor < 1);
    }
  }
});
