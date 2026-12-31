import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { coarsenHumanHairGrid } from "./coarsenHumanHairGrid";

const SIZE: readonly [number, number, number] = [16, 16, 16];

function fill(density: (x: number, y: number, z: number) => number): Float32Array {
  return Float32Array.from({ length: 16 ** 3 }, (_: unknown, at: number): number =>
    density(at % 16, Math.floor(at / 16) % 16, Math.floor(at / 256)));
}

test("a narrow patch reads the cells and a wide one their mean, less for an open cone", (): void => {
  const even: ReturnType<typeof coarsenHumanHairGrid> = coarsenHumanHairGrid(fill((): number => 0.5), SIZE);
  assert.ok(nclose(even(7, 7, 7, 1), 0.5, 1e-6));
  assert.ok(nclose(even(7.3, 6.1, 8.8, 4), 0.5 / 1.66, 1e-6));
  // Planes of hair one cell apart fill half of any patch two cells wide.
  const planes: ReturnType<typeof coarsenHumanHairGrid> = coarsenHumanHairGrid(fill((x: number): number => x % 2), SIZE);
  assert.ok(nclose(planes(7, 7, 7, 0), 1, 1e-6));
  assert.ok(nclose(planes(8, 7, 7, 0), 0, 1e-6));
  for (const x of [7, 7.5, 8, 9.2]) assert.ok(nclose(planes(x, 7, 7, 2), 0.5 / 1.22, 1e-6));
});

test("a wide patch fades at the border and sees nothing beyond it", (): void => {
  const even: ReturnType<typeof coarsenHumanHairGrid> = coarsenHumanHairGrid(fill((): number => 1), SIZE);
  // The border stands half a cell outside the centre of the last one.
  assert.ok(nclose(even(15, 7, 7, 4), 0.25 / 1.66, 1e-6));
  assert.equal(even(15.5, 7, 7, 4), 0);
  assert.equal(even(7, -3, 7, 1), 0);
});

test("empty interpolation cubes need no density reads after preparation", (): void => {
  const data = fill((x, y, z) => x === 8 && y === 6 && z === 10 ? 1 : 0);
  let reads: number = 0;
  const sample = coarsenHumanHairGrid(new Proxy(data, {
    get(target, property) {
      if (typeof property === "string" && /^\d+$/u.test(property)) ++reads;
      return Reflect.get(target, property);
    },
  }), SIZE);
  assert.equal(reads, data.length);
  reads = 0;
  for (const x of [0, 1.5, 6.9, 9, 14.5]) assert.equal(sample(x, 6, 10, 0), 0);
  assert.equal(reads, 0);
  for (const x of [7.5, 8.5])
    for (const y of [5.5, 6.5])
      for (const z of [9.5, 10.5]) assert.equal(sample(x, y, z, 0), 0.125);
  assert.ok(reads > 0);
});

test("narrow reads keep the prepared grid strides and the original corner order", (): void => {
  let reads: number = 0;
  const size = new Proxy(SIZE, {
    get(target, property) {
      if (property === "0" || property === "1" || property === "2") ++reads;
      return Reflect.get(target, property);
    },
  });
  const data = fill((x, y, z) => (x + 2 * y + 3 * z) % 7 / 7);
  const sample = coarsenHumanHairGrid(data, size);
  assert.ok(reads <= 3);
  reads = 0;
  for (const x of [-0.49, 0, 0.1, 5.2, 14.9, 15, 15.49]) {
    const a: number = Math.min(15, Math.max(0, x + 0.5 - 0.5));
    const i: number = Math.floor(a);
    let expected: number = 0;
    for (const k of [0, 1])
      for (const j of [0, 1])
        for (const h of [0, 1]) {
          const share = (h ? a - i : 1 - a + i) * (j ? 0.25 : 0.75) * (k ? 0.75 : 0.25);
          if (share > 0) expected += share * data[i + h + 16 * (j + 16 * k)]!;
        }
    assert.equal(sample(x, 0.25, 0.75, 0), expected);
  }
  assert.equal(reads, 0);
});
