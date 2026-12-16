import assert from "node:assert/strict";
import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import { describe, test } from "vitest";

import type { IGltfBuffer } from "./IGltfBuffer";
import { planGltfMorphs } from "./planGltfMorphs";

function buffer(): IGltfBuffer {
  return { length: 0, limit: 1024, accessors: [], views: [], streams: [] };
}

describe("relative morph streams", (): void => {
  test("uses the smallest legal sparse index and one support for both semantics", (): void => {
    for (const [vertex, component] of [[255, 5121], [256, 5123], [65535, 5123], [65536, 5125]] as const) {
      const data: IGltfBuffer = buffer();
      const result: ReturnType<typeof planGltfMorphs> = planGltfMorphs(data, [{
        name: "delta", positions: [0.5, 0, -0.25], normals: [0, 0.25, 0], indices: [vertex],
      }], vertex + 1, "mesh");
      assert.ok("attributes" in result);
      assert.equal(data.views.length, 3);
      const [position, normal]: IGltfBuffer["accessors"] = data.accessors;
      assert.equal(position!.count, vertex + 1);
      assert.equal(position!.sparse!.indices.componentType, component);
      assert.equal(position!.sparse!.indices.bufferView, normal!.sparse!.indices.bufferView);
      assert.deepEqual(position!.min, [0, 0, -0.25]);
      assert.deepEqual(position!.max, [0.5, 0, 0]);
      assert.equal(data.views[1]!.byteOffset, 4);
      assert.equal(data.views[2]!.byteOffset, 16);
      assert.equal(data.length, 28);
    }
  });

  test("excludes implicit zero from full support and records the maximum local vector error", (): void => {
    const data: IGltfBuffer = buffer();
    const result: ReturnType<typeof planGltfMorphs> = planGltfMorphs(data, [{
      name: "dense", positions: [0.5, 0.5, -1, 0.1, 0.1, -1], normals: null,
    }], 2, "mesh");
    assert.ok("attributes" in result);
    const rounded: number = 13421773 / 134217728;
    assert.deepEqual(data.accessors[0]!.min, [rounded, rounded, -1]);
    assert.deepEqual(data.accessors[0]!.max, [0.5, 0.5, -1]);
    const residual: number = rounded - 0.1;
    assert.equal(result.evidence[0]![0]!.maximum, Math.sqrt(2 * residual * residual));
    assert.equal(result.evidence[0]![0]!.witness.at(-1), "1");
  });

  test("refuses malformed sparse supports and unencodable channels", (): void => {
    const target: IAutoMovieMeshMorphTarget = {
      name: "delta", indices: [0, 1], positions: [1, 0, 0, 0, 0, 1], normals: null,
    };
    for (const indices of [[0, 0], [1, 0], [-1, 1], [0, 1.5], [0, 3], [0]])
      assert.ok("domain" in planGltfMorphs(buffer(), [{ ...target, indices }], 3, "mesh"));
    assert.ok("domain" in planGltfMorphs(buffer(), [target, target], 3, "mesh"));
    target.positions[0] = Number.MAX_VALUE;
    assert.ok("domain" in planGltfMorphs(buffer(), [target], 3, "mesh"));
  });
});
