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
