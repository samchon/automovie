import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readHumanMouthRimSides } from "./readHumanMouthRimSides";

describe("readHumanMouthRimSides", (): void => {
  test("a refined wet rim pairs each half-step through both corners and the clock wrap", (): void => {
    // The reflected upper edge runs towards +Z. Refine a diamond once,
    // alternating diagonals so the paired band row cannot depend on them.
    const phase: number[] = [0, 0.5, 1, 0.5, 0, -0.5, -1, -0.5];
    const n: number = phase.length;
    const coordinates: number[] = phase.flatMap((angle) => [0, 0, angle]);
    const indices: number[] = [];
    for (let a = 0; a < n; ++a) {
      const b: number = (a + 1) % n;
      coordinates.push(1, 1, (a === n - 1 ? -1 : a) * Math.PI / 4);
      if (a % 2) indices.push(a, b, a + n, b, b + n, a + n);
      else indices.push(a, b, b + n, a, b + n, a + n);
    }
    const crease: Map<number, number> = new Map();
    const sides: Int8Array = readHumanMouthRimSides(indices, coordinates, ["head.mass", "band.mouth"], crease);
    assert.deepEqual([...sides.subarray(0, n)], [1, 1, 1, -1, -1, -1, 1, 1]);
    assert.equal(crease.size, n);
    for (let i = 0; i < n; ++i) assert.equal(crease.get(i + n), i);
  });

  test("an incomplete clock cycle cannot drive a crease", (): void => {
    const coordinates: number[] = [
      0, 1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1,
      1, 1, 0, 1, 1, Math.PI / 2, 1, 1, Math.PI, 1, 1, Math.PI,
    ];
    const indices: number[] = [];
    for (let a: number = 0; a < 4; ++a) {
      const b: number = (a + 1) % 4;
      indices.push(a, b, a + 4, b, b + 4, a + 4);
    }
    const crease: Map<number, number> = new Map();
    const sides: Int8Array = readHumanMouthRimSides(indices, coordinates, ["trunk", "band.mouth"], crease);
    assert.deepEqual([...sides.subarray(0, 4)], [1, 1, -1, 1]);
    assert.equal(crease.size, 0);
  });

  test("names a rim vertex's lip by the band clocks it shares triangles with", (): void => {
    const owners: string[] = ["trunk", "band.mouth"];
    // [owner, station, phase]: two rim vertices, the band's vertices near clock
    // 0 and near clock pi, and a trunk vertex off the rim.
    const coordinates: number[] = [
      [0, 0, 0],
      [0, 0, 0],
      [1, 1, -0.1],
      [1, 1, 0.1],
      [1, 1, Math.PI - 0.1],
      [1, 1, Math.PI + 0.1],
      [0, 5, 0],
    ].flat();
    const indices: number[] = [0, 2, 3, 1, 4, 5, 0, 1, 6];
    assert.deepEqual([...readHumanMouthRimSides(indices, coordinates, owners)], [1, -1, 0, 0, 0, 0, 0]);
  });

  test("names no side without a band", (): void => {
    assert.deepEqual([...readHumanMouthRimSides([0, 1, 2], [0, 0, 0, 0, 1, 0, 0, 1, 1], ["trunk"])], [0, 0, 0]);
  });
});
