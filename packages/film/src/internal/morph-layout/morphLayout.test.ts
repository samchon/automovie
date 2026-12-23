import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { partitionMorphs } from "./partitionMorphs";
import { planMorphTextures } from "./planMorphTextures";

const lift = (name: string, ...indices: number[]): IAutoMovieMeshMorphTarget =>
  ({ name, indices, positions: indices.flatMap(() => [0, 1, 0]), normals: null });

test("holds every entry within the limits of the device it is given", (): void => {
  for (const textureSize of [64, 2048])
    for (const positions of [0, 1, 63, 64, 65, 4000]) {
      const [offsets, entries, ...others] = planMorphTextures({ vertices: 999, targets: 3, positions, normals: 0 }, { textureSize, targets: 3 });
      assert.deepEqual(others, []);
      assert.ok(offsets!.width * offsets!.height >= 1000 && entries!.width * entries!.height >= Math.max(1, positions));
      assert.ok(Math.max(offsets!.width, offsets!.height, entries!.width, entries!.height) <= textureSize);
    }
  const counts = { vertices: 3, targets: 4, positions: 4097, normals: 1 };
  assert.throws(() => planMorphTextures(counts, { textureSize: 64, targets: 4 }), RangeError);
  assert.throws(() => planMorphTextures(counts, { textureSize: 128, targets: 3 }), /at most 3 targets/u);
  assert.deepEqual(planMorphTextures(counts, { textureSize: 128, targets: 4 }).map(({ role }) => role),
    ["positionOffsets", "positionEntries", "normalOffsets", "normalEntries"]);
});

test("joins the targets that meet at a vertex or on a triangle and no others", (): void => {
  // Five triangles without a common vertex.
  const indices: number[] = Array.from({ length: 15 }, (_, i) => i);
  const targets = [lift("a", 3), lift("b", 6), lift("c", 4), lift("d", 6, 9)];
  const { regions, order, start } = partitionMorphs({}, 15, indices, targets);
  // The second triangle joins a and c. Vertex 6 joins b and d, which also moves the fourth triangle.
  assert.deepEqual(regions, [[0, 2], [1, 3]]);
  assert.deepEqual([...start], [0, 2, 3, 5]);
  assert.deepEqual([...order], [0, 4, 1, 2, 3]);
});
