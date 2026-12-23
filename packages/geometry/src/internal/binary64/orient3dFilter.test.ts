import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { orient3d } from "./orient3d";
import { orient3dFilter } from "./orient3dFilter";

const A: readonly number[] = [0, 0, 0];
const B: readonly number[] = [1, 0, 0];
const C: readonly number[] = [0, 1, 0];

describe("orient3dFilter", () => {
  test("settles the sign of a clear volume as the exact predicate does", () => {
    for (const height of [-1e-9, 1e-9, 2]) {
      const settled: number = orient3dFilter(A, B, C, [0.3, 0.2, height]);
      assert.notEqual(settled, 0);
      assert.equal(
        Math.sign(settled),
        Math.sign(orient3d(0, 0, 0, 1, 0, 0, 0, 1, 0, 0.3, 0.2, height)),
      );
    }
  });

  test("leaves a volume within its rounding open", () => {
    const far: number = 1e8;
    const at = (x: number, y: number, z: number): number[] => [x + far, y + far, x + y + z];
    const [a, b, c, d] = [at(0.1, 0.2, 0), at(1.3, 0.7, 0), at(0.4, 1.9, 0), at(0.6, 0.8, 0)];
    assert.equal(orient3dFilter(A, B, C, [0.5, 0.5, 0]), 0);
    const settled: number = orient3dFilter(a!, b!, c!, d!);
    const exact: number = orient3d(
      a![0]!, a![1]!, a![2]!, b![0]!, b![1]!, b![2]!,
      c![0]!, c![1]!, c![2]!, d![0]!, d![1]!, d![2]!,
    );
    assert.ok(settled === 0 || Math.sign(settled) === Math.sign(exact));
  });
});
