import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { buildHumanShapeModel } from "./buildHumanShapeModel";

// The first triangle meets three parts. The last one shares two of its
// corners with the first. The part order differs from the triangle order.
test.each([1, 2])("assigns each corner once across %i copies of a junction", (copies) => {
  const parts = ["head", "lips", "ear.right", "unused"];
  const repeat = (values: number[]) => Array.from({ length: copies }, () => values).flat();
  const indices = Uint32Array.from(repeat([1, 2, 4, 2, 3, 1, 0, 1, 2, 4, 1, 5]));
  const positions = Float64Array.from({ length: 18 }, (_, i) => -i);
  const normals = Float64Array.from({ length: 18 }, (_, i) => (i - 9) / 16);
  let reads = 0;
  const owners = new Proxy(Int32Array.of(0, 0, 1, 1, 2, 2), {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key, target);
    },
  });
  const model = buildHumanShapeModel("junction", {
    indices, positions, normals, owners, parts, notes: [], charts: new Float64Array(),
  });
  assert.deepEqual(model.parts.map((part) => part.id), parts.slice(0, 3));
  for (const [i, vertices, local] of [
    [0, [0, 1, 2], [0, 1, 2]],
    [1, [2, 3, 1], [0, 1, 2]],
    [2, [1, 2, 4, 5], [0, 1, 2, 2, 0, 3]],
  ] as const) {
    const { geometry } = model.parts[i]!;
    assert.ok(geometry.type === "mesh");
    const mesh = geometry.mesh;
    assert.deepEqual(mesh.physicalVertices, {
      sources: [{ domain: "junction", id: 0, count: 6 }], vertices,
    });
    assert.deepEqual(mesh.indices, repeat([...local]));
    for (const channel of ["positions", "normals"] as const) {
      const input = channel === "positions" ? positions : normals;
      const expected = vertices.flatMap((v) => Array.from(input.slice(3 * v, 3 * v + 3)));
      assert.deepEqual(mesh[channel], expected);
    }
  }
  assert.equal(reads, indices.length);
  // The collinear test rows can be indexed but cannot be drawn.
  const made = AutoMovieGeometryModel.assembleModel(model);
  assert.ok(!made.success && !made.value);
  assert.match(made.errors[0]!.reason, /degenerate/);
});

test("a flat triangle reports its part while an independent patch remains visible", () => {
  const model = buildHumanShapeModel("patches", {
    indices: Uint32Array.of(0, 1, 2, 3, 4, 5),
    positions: Float64Array.of(0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 1, 0, 1, 1, 0, 0, 2, 0),
    normals: Float64Array.from({ length: 18 }, (_, i) => i % 3 === 2 ? 1 : 0),
    owners: Int32Array.of(0, 0, 0, 1, 1, 1), parts: ["bad", "good"], notes: [], charts: new Float64Array(),
  });
  const made = AutoMovieGeometryModel.assembleModel(model);
  assert.ok(!made.success && made.value);
  assert.deepEqual(made.errors[0]!.via?.[0]?.segments, ["parts", 0, "shape"]);
  assert.deepEqual(made.value.parts.map(({ id }) => id), ["good"]);
});
