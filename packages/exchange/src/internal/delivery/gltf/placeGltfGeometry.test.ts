import assert from "node:assert/strict";
import type { IAutoMovieGeometry } from "@automovie/interface";
import { describe, test } from "vitest";

import type { IGltfBuffer } from "./IGltfBuffer";
import type { IGltfGeometryBlock } from "./IGltfGeometryBlock";
import { placeGltfGeometry } from "./placeGltfGeometry";

/** Neither surface has a fault to tell. */
function silent(): never {
  throw new Error("A sound surface was reported.");
}

function buffer(): IGltfBuffer {
  return { length: 0, limit: 4096, streams: [], views: [], accessors: [] };
}

describe("geometry blocks in different documents", (): void => {
  test.each([true, false])("relocates dense and sparse indices with padding in either order (%s)", (first: boolean): void => {
    const cache: Map<IAutoMovieGeometry, IGltfGeometryBlock> = new Map();
    const source: IAutoMovieGeometry = {
      type: "mesh", mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], normals: null, uvs: null, skin: null,
        targets: [
          { name: "delta", positions: [0.5, 0, 0], indices: [2], normals: [0, 0, 0.5] },
          { name: "empty", positions: [], indices: [], normals: null },
        ],
      },
    };
    const empty: IGltfBuffer = buffer();
    const prefixed: IGltfBuffer = buffer();
    prefixed.length = 1;
    prefixed.views.push({ buffer: 0, byteOffset: 0, byteLength: 1 });
    prefixed.streams.push({ component: 5121, offset: 0, values: [5] });
    prefixed.accessors.push({ bufferView: 0, count: 1, componentType: 5121, type: "SCALAR" });
    // One more view than accessor. An image can consume a view directly.
    prefixed.views.push({ buffer: 0, byteOffset: 0, byteLength: 1 });
    for (const output of first ? [empty, prefixed] : [prefixed, empty]) {
      const plan: ReturnType<typeof placeGltfGeometry> = placeGltfGeometry(output, source, 4, "triangle", cache, silent);
      assert.ok("attributes" in plan && plan.morphs);
      assert.equal(plan.meshes.size, 0);
      assert.equal(plan.tangents.size, 0);
      plan.meshes.set(1, 7);
      plan.tangents.set("null", { accessor: 27, values: new Float32Array() });
      const accessor: number = output === empty ? 0 : 1;
      const view: number = output === empty ? 0 : 2;
      const offset: number = output === empty ? 0 : 4;
      assert.equal(plan.indices, accessor + 1);
      assert.equal(plan.attributes.NORMAL, accessor + 2);
      assert.equal(plan.morphs.attributes[0]!.POSITION, accessor + 3);
      assert.equal(plan.morphs.attributes[1]!.NORMAL, accessor + 5);
      assert.equal(output.accessors[accessor + 2]!.bufferView, view + 2);
      assert.equal(output.accessors[accessor + 3]!.sparse!.indices.bufferView, view + 3);
      assert.equal(output.accessors[accessor + 4]!.sparse!.values.bufferView, view + 5);
      // Three VEC3s, three bytes of indices plus one pad, three normals.
      assert.equal(output.views[view + 3]!.byteOffset, offset + 76);
      assert.equal(output.streams[accessor + 4]!.offset, offset + 80);
      assert.equal(output.length, offset + 140);
    }
    assert.equal(empty.streams[0]!.values, prefixed.streams[1]!.values);
    const small: IGltfBuffer = { ...buffer(), limit: 139 };
    const refused: ReturnType<typeof placeGltfGeometry> = placeGltfGeometry(small, source, 4, "limited", cache, silent);
    assert.ok("domain" in refused && refused.kind === "capacity" && refused.path === "limited");
  });

  test("relocates every coordinate set of a labelled triangle", (): void => {
    const cache: Map<IAutoMovieGeometry, IGltfGeometryBlock> = new Map();
    const source: IAutoMovieGeometry = {
      type: "mesh", mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], normals: null, skin: null,
        uvs: null, moreUvs: [[0, 0, 1, 0, 0, 1], [1, 1, 0, 1, 1, 0]],
      },
    };
    const prefixed: IGltfBuffer = buffer();
    prefixed.accessors.push({ bufferView: 0, count: 1, componentType: 5121, type: "SCALAR" });
    for (const [output, first] of [[buffer(), 0], [prefixed, 1]] as const) {
      const plan: ReturnType<typeof placeGltfGeometry> = placeGltfGeometry(output, source, 4, "triangle", cache, silent);
      assert.ok("uvs" in plan);
      // The positions and the indices come before the sets.
      assert.deepEqual([...plan.uvs].map(([set, { accessor }]): number[] => [set, accessor]), [[1, first + 2], [2, first + 3]]);
      assert.deepEqual(Array.from(plan.uvs.get(2)!.packed), [1, 1, 0, 1, 1, 0]);
      assert.equal(plan.attributes.NORMAL, first + 4);
    }
  });
});
