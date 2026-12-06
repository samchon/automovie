import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mergeMeshes } from "./mergeMeshes";

const triangle = (z: number): IAutoMovieMesh => ({
  positions: [0, 0, z, 1, 0, z, 0, 1, z],
  normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
  uvs: [0, 0, 1, 0, 0, 1],
  indices: [0, 1, 2],
  skin: null,
});

describe("mergeMeshes", (): void => {
  test("concatenates members and offsets each member's indices by the vertices before it", (): void => {
    const merged: IAutoMovieMesh = mergeMeshes([triangle(0), { ...triangle(1), indices: [2, 1, 0] }]);
    assert.deepEqual(merged.positions, [...triangle(0).positions, ...triangle(1).positions]);
    assert.deepEqual(merged.indices, [0, 1, 2, 5, 4, 3]);
    assert.equal(merged.normals!.length, 18);
    assert.deepEqual(merged.uvs, [...triangle(0).uvs!, ...triangle(1).uvs!]);
    assert.equal(merged.colors, undefined);
    assert.equal(merged.reliefWeights, undefined);
  });

  test("indexes an unindexed member consecutively and drops attributes any member lacks", (): void => {
    const merged: IAutoMovieMesh = mergeMeshes([triangle(0), { ...triangle(1), indices: null, normals: null, uvs: null }]);
    assert.deepEqual(merged.indices, [0, 1, 2, 3, 4, 5]);
    assert.equal(merged.normals, null);
    assert.equal(merged.uvs, null);
  });

  test("fills white colours and full relief for members without them", (): void => {
    const merged: IAutoMovieMesh = mergeMeshes([{ ...triangle(0), colors: [0, 0, 0, 0.5, 0.5, 0.5, 1, 0, 0], reliefWeights: [0, 0.5, 1] }, triangle(1)]);
    assert.deepEqual(merged.colors, [0, 0, 0, 0.5, 0.5, 0.5, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
    assert.deepEqual(merged.reliefWeights, [0, 0.5, 1, 1, 1, 1]);
  });

  test("refuses skinning and per-vertex attributes of the wrong length", (): void => {
    assert.throws(
      () => mergeMeshes([{ ...triangle(0), skin: {} as IAutoMovieMesh["skin"] }]),
      /^Error: procedural rigid-mesh merge does not accept skinning$/,
    );
    assert.throws(() => mergeMeshes([triangle(0), { ...triangle(1), normals: [0, 0, 1] }]), /^Error: mesh merge member\[1\] needs one normal per vertex$/);
    assert.throws(() => mergeMeshes([{ ...triangle(0), uvs: [0, 0] }]), /^Error: mesh merge member\[0\] needs one uv pair per vertex$/);
    assert.throws(() => mergeMeshes([{ ...triangle(0), colors: [1] }]), /^Error: mesh merge member\[0\] needs one colour per vertex$/);
    assert.throws(() => mergeMeshes([{ ...triangle(0), reliefWeights: [1] }]), /^Error: mesh merge member\[0\] needs one relief weight per vertex$/);
  });
});
