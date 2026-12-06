import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareInteractionMeshBone } from "./prepareInteractionMeshBone";

describe("prepareInteractionMeshBone", () => {
  test("indexes both ends' coordinates, the first end then the second", () => {
    assert.deepEqual(prepareInteractionMeshBone({ from: 2, to: 0, length: 1 }).index, [6, 7, 8, 0, 1, 2]);
  });

  test("reads the difference, its length and the miss from the rest length", () => {
    const x: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 3, 4, 12);
    const read = prepareInteractionMeshBone({ from: 2, to: 0, length: 10 }).read(x);
    assert.deepEqual([read.dx, read.dy, read.dz], [3, 4, 12]);
    assert.ok(nclose(read.length, 13));
    assert.ok(nclose(read.miss, 3));
  });

  test("misses nothing at its rest length and is short when compressed", () => {
    const bone = prepareInteractionMeshBone({ from: 0, to: 1, length: 2 });
    assert.ok(nclose(bone.read(Float64Array.of(0, 0, 0, 0, 2, 0)).miss, 0));
    assert.ok(bone.read(Float64Array.of(0, 0, 0, 0, 1, 0)).miss < 0);
  });
});
