import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import assert from "node:assert/strict";

/** Compare the ordered samples against a full solve on each side. */
export function assertMirroredTargets(
  paired: readonly IAutoMovieMeshMorphTarget[],
  independent: readonly IAutoMovieMeshMorphTarget[],
): void {
  assert.equal(paired.length, independent.length);
  for (const [k, expected] of independent.entries()) {
    const actual = paired[k]!;
    assert.equal(actual.name, expected.name);
    assert.deepEqual(actual.indices, expected.indices);
    assert.deepEqual(actual.weight, expected.weight);
    assert.equal(actual.positions.length, expected.positions.length);
    assert.equal(actual.normals!.length, expected.normals!.length);
    for (let i: number = 0; i < expected.positions.length; ++i)
      assert.ok(Math.abs(actual.positions[i]! - expected.positions[i]!) < 1e-7);
    for (let i: number = 0; i < expected.normals!.length; ++i)
      assert.ok(Math.abs(actual.normals![i]! - expected.normals![i]!) < 1e-5);
  }
}
