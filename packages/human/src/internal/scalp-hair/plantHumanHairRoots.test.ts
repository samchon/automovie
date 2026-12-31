import assert from "node:assert/strict";
import { test } from "vitest";

import { plantHumanHairRoots } from "./plantHumanHairRoots";

test("only faces drawing follicles need a second read of their corners", (): void => {
  for (const faces of [16, 32]) {
    const vertices: number[] = [0, 0.1, 0, 0, 0.1, 0.01, 0.01, 0.1, 0];
    const indices: number[] = Array.from({ length: 3 * faces }, (_, i) => i % 3);
    let reads: number = 0;
    const positions: number[] = new Proxy(vertices, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const skin = {
      coordinates: new Float64Array(9), owners: ["head.mass"],
      bodyMesh: { positions, indices, skin: null, normals: null, uvs: null },
    };
    for (const density of [5000, 20_000]) {
      reads = 0;
      const roots = plantHumanHairRoots(skin, () => 0.02, density, 42);
      assert.ok(roots.count > 0);
      if (density === 5000) assert.ok(roots.count < faces);
      else assert.equal(roots.count, faces);
      assert.ok(reads <= vertices.length + 9 * (faces + roots.count));
      assert.deepEqual(roots, plantHumanHairRoots({
        ...skin, bodyMesh: { ...skin.bodyMesh, positions: vertices },
      }, () => 0.02, density, 42));
      for (let i: number = 0; i < roots.count; ++i) {
        assert.ok(Math.abs(roots.positions[3 * i + 1]! - 0.1) < 1e-15);
        assert.equal(roots.normals[3 * i + 1], 1);
      }
    }
    reads = 0;
    assert.throws(() => plantHumanHairRoots(skin, () => 0.02, 0, 42), /no scalp/u);
    assert.ok(reads <= vertices.length + 9 * faces);
  }
});
