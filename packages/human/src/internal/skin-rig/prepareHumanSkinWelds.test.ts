import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanPhysicalVertices } from "./prepareHumanPhysicalVertices";
import { prepareHumanSkinWelds } from "./prepareHumanSkinWelds";

test("keeps independent grid ties, seam order and separate opposing lip rims", (): void => {
  // In micrometres, ±5 is exactly half a smoothing cell. Vertices 0 and
  // 1 share a nanometre cell across that boundary. Vertices 6 and 7 are
  // opposite rims in one smoothing cell and have no physical alias.
  const x: number[] = [
    -5.0001e-6, -4.9999e-6, -0, 0, 5e-6, 4.9999e-6,
    1e-6, -1e-6, -5e-6, 7e-6, -5.0001e-6,
  ];
  const { micro, nano, groups } = prepareHumanSkinWelds(
    x.flatMap((v: number): number[] => [v, 0, 0]),
  );
  assert.deepEqual(micro, Int32Array.of(0, 1, 1, 1, 4, 1, 1, 1, 1, 4, 0));
  assert.deepEqual(nano, Int32Array.of(0, 0, 2, 2, 4, 4, 6, 7, 0, 9, 0));
  assert.deepEqual(groups, [
    Int32Array.of(1, 2, 3, 5, 6, 7, 8),
    Int32Array.of(4, 9),
    Int32Array.of(0, 10),
  ]);
  assert.deepEqual(prepareHumanPhysicalVertices(nano)?.vertices, [
    0, 0, 1, 1, 2, 2, null, null, 0, null, 0,
  ]);
});

test("hash collisions do not create aliases or duplicate chains", (): void => {
  // The low three bits of all quantized coordinates coincide on both grids.
  const { micro, nano, groups } = prepareHumanSkinWelds([0, 0, 0, 1, 0, 0, 2, 0, 0]);
  assert.deepEqual(micro, Int32Array.of(0, 1, 2));
  assert.deepEqual(nano, Int32Array.of(0, 1, 2));
  assert.equal(prepareHumanPhysicalVertices(nano), undefined);
  assert.equal(groups.length, 0);
});
