import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import { locateMeshGap } from "./locateMeshGap";
import { measureMeshGap } from "./measureMeshGap";
import { prepareMeshGapSurface } from "./prepareMeshGapSurface";

function mesh(positions: number[]): IAutoMovieMesh {
  return { positions, indices: null, normals: null, uvs: null, skin: null };
}
const floor = prepareMeshGapSurface(mesh([0, 0, 0, 4, 0, 0, 0, 4, 0]), "Floor");

describe("locateMeshGap", () => {
  test("names a corner and the place on the face below it, in either order", () => {
    const tip = prepareMeshGapSurface(mesh([1, 1, 0.5, 1, 2, 2, 2, 1, 2]), "Tip");
    assert.deepEqual(locateMeshGap(tip, floor), { distance: 0.5, first: [1, 1, 0.5], second: [1, 1, 0] });
    assert.deepEqual(locateMeshGap(floor, tip), { distance: 0.5, first: [1, 1, 0], second: [1, 1, 0.5] });
  });

  test("names the places of two edges that pass each other", () => {
    const blade = prepareMeshGapSurface(mesh([2, -1, 1, 2, -1, -1, 2, -3, 0]), "Blade");
    assert.deepEqual(locateMeshGap(floor, blade), { distance: 1, first: [2, 0, 0], second: [2, -1, 0] });
  });

  test("subtracts the two face margins before selecting a pair, even past a raw zero", () => {
    for (const sign of [1, -1]) {
      const rows: number[] = Array.from({ length: 32 }, (_, k) => sign * (15 - k));
      const make = (upper: boolean) => prepareMeshGapSurface(mesh(rows.flatMap((i, k) => {
        const x: number = 4 * i;
        const z: number = upper && k !== rows.length - 1 ? 1 / 4 : 0;
        return [x, 0, z, x + 1, 0, z, x, 1, z];
      })), "patches");
      const first = make(true);
      const second = make(false);
      const near = new Float64Array(rows.length);
      const far = new Float64Array(rows.length);
      near[0] = near[2] = 1 / 8;
      far[0] = far[2] = 1 / 2;
      assert.equal(locateMeshGap(first, second).distance, 0);
      for (const reverse of [false, true]) {
        const hit = reverse
          ? locateMeshGap(second, first, { first: far, second: near })
          : locateMeshGap(first, second, { first: near, second: far });
        assert.equal(hit.distance, -3 / 8);
        assert.ok(hit.first[0]! >= rows[0]! * 4 && hit.first[0]! <= rows[0]! * 4 + 1);
        assert.equal(hit.first[0], hit.second[0]);
        assert.equal(hit.first[2], reverse ? 0 : 1 / 4);
        assert.equal(hit.second[2], reverse ? 1 / 4 : 0);
      }
      assert.equal(locateMeshGap(first, second, { second: far }).distance, -1 / 4);
      assert.equal(locateMeshGap(first, second).distance, 0);
    }
  });

  test("takes the nearest of many triangles and agrees with the measured gap", () => {
    const steps: number[] = [];
    for (let i: number = 0; i < 40; ++i) {
      const z: number = 0.25 + Math.abs(i - 23) / 4;
      steps.push(3 * i, 0, z, 3 * i + 1, 0, z, 3 * i, 1, z);
    }
    const stairs = prepareMeshGapSurface(mesh(steps), "Stairs");
    const ground = prepareMeshGapSurface(mesh([-200, -200, 0, 400, -200, 0, -200, 400, 0]), "Ground");
    const found = locateMeshGap(stairs, ground);
    assert.equal(found.distance, measureMeshGap(stairs, ground));
    assert.equal(found.distance, 0.25);
    assert.ok(found.first[0]! >= 69 && found.first[0]! <= 70, `${found.first[0]}`);
    assert.equal(found.second[2], 0);
  });
});
