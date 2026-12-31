import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import type { IViolationAppendRangeSink } from "../validation-diagnostics/IViolationAppendRangeSink";

import { validateMesh } from "./validateMesh";

/** A range sink that records each fault as [kind, path, value]. */
function check(over: object): unknown[][] {
  const items: unknown[][] = [];
  const out = {
    push: (kind: unknown, path: unknown, _: unknown, value: unknown): void => void items.push([kind, path, value]),
    range: (path: string, value: number, min: number, max: number): void => {
      if (!(value >= min && value <= max)) items.push(["range", path, value]);
    },
  };
  const mesh = { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: [0, 1, 2], skin: null, ...over };
  validateMesh(mesh as IAutoMovieMesh, "$m", new Set(["chassis"]), out as unknown as IViolationAppendRangeSink);
  return items;
}

describe("validateMesh", (): void => {
  test("one indexed triangle with matching attribute buffers is valid", (): void => {
    assert.deepEqual(check({ normals: [0, 0, 1, 0, 0, 1, 0, 0, 1], uvs: [0, 0, 1, 0, 0, 1], moreUvs: [[1, 1, 0, 1, 1, 0]], colors: [1, 1, 1, 0, 0, 0, 0.5, 0.5, 0.5], reliefWeights: [0, 1, 2] }), []);
  });

  test("a mesh with no vertex is refused", (): void => {
    assert.deepEqual(check({ positions: [], indices: null }), [["type", "$m.positions", 0]]);
  });

  test("attribute buffers must match the vertex count", (): void => {
    const paths = check({ normals: [0, 0, 1], uvs: [0, 0, 1, 0], moreUvs: [[0, 0, 1, 0, 0, 1], [0, 0]], reliefWeights: [1] }).map((item) => item[1]);
    assert.deepEqual(paths, ["$m.normals", "$m.uvs", "$m.moreUvs[1]", "$m.reliefWeights"]);
  });

  test("colour components lie in [0, 1] and relief weights are nonnegative", (): void => {
    assert.deepEqual(check({ colors: [0, 0, 0, 1.5, 0, 0, 0, 0, -0.5], reliefWeights: [0, -1, 0] }), [
      ["range", "$m.colors[3]", 1.5],
      ["range", "$m.colors[8]", -0.5],
      ["range", "$m.reliefWeights[1]", -1],
    ]);
  });

  test("a skin over parts is packed as one over a skeleton, and its joints are left to the model", (): void => {
    const rest = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
    const skin = { joints: ["strut", "stay"], binds: [rest, rest], boneIndices: [0, 1, 0, 0, 0, 2, 0, 0, 1, 0, 0, 0], weights: [0.5, 0.5, 0, 0, 1, 0, 0, 0, 0.5, 0.25, 0, 0] };
    // The weight-sum evidence records the violating window's total: the
    // validator reads typed or plain slots by index, and the sum is what the
    // range rule checks.
    assert.deepEqual(check({ skin }), [
      ["range", "$m.skin.boneIndices[5]", 2],
      ["range", "$m.skin.weights[8]", 0.75],
    ]);
    const wide = { ...skin, influences: 6, boneIndices: Array.from({ length: 18 }, () => 1),
      weights: [0.5, 0, 0, 0, 0, 0.5, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1] };
    assert.deepEqual(check({ skin: wide }), []);
    assert.deepEqual(check({ skin: { ...wide, influences: 0 } }), [["range", "$m.skin.influences", 0]]);
  });

  test("skips topology on malformed references while keeping independent findings", () => {
    for (const bad of [0.5, NaN, undefined, 3, -1]) {
      const indices: number[] = [0, 1, 2];
      if (bad === undefined) delete indices[1];
      else indices[1] = bad;
      let reads: number = 0;
      const guarded = new Proxy(indices, {
        get(list, key, receiver) {
          if (key === "1" && ++reads > 1) assert.fail("invalid index revisited");
          return Reflect.get(list, key, receiver);
        },
      });
      const items = check({ indices: guarded, targets: [{ name: "a", positions: [], normals: null }] });
      assert.deepEqual(items.map((item) => item[1]), ["$m.indices[1]", "$m.targets[0].positions"]);
      assert.ok(Object.is(items[0]![2], bad));
      indices[1] = 1;
      assert.deepEqual(check({ indices }), []);
    }
    const incomplete = check({ positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1] });
    assert.deepEqual(incomplete.map((item) => item[1]), ["$m.positions"]);
  });

  test("an index must be an integer vertex reference", (): void => {
    const items = check({ indices: [0, 3, 0.5] }).filter((item) => String(item[1]).startsWith("$m.indices["));
    assert.deepEqual(items, [
      ["range", "$m.indices[1]", 3],
      ["range", "$m.indices[2]", 0.5],
    ]);
  });
});
