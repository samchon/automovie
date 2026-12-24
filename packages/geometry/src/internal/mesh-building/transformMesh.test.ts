import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import { transformMesh } from "./transformMesh";

const triangle = (): IAutoMovieMesh => ({
  positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
  normals: [0, 0, 1, Math.SQRT1_2, Math.SQRT1_2, 0, 0, 0, 1],
  uvs: [0, 0, 1, 0, 0, 1],
  indices: [0, 1, 2],
  skin: null,
});

const near = (actual: ArrayLike<number>, expected: readonly number[], label: string): void =>
  assert.ok(actual.length === expected.length && Array.from(actual).every((x: number, i: number): boolean => Math.abs(x - expected[i]!) < 1e-15), `${label}: ${Array.from(actual)}`);

describe("transformMesh", (): void => {
  test("scales, rotates, then translates positions and keeps the winding", (): void => {
    const source: IAutoMovieMesh = triangle();
    const mesh: IAutoMovieMesh = transformMesh(source, {
      translation: { x: 0, y: 0, z: 1 },
      rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      scale: { x: 2, y: 1, z: 1 },
    });
    // (1, 0, 0) scales to (2, 0, 0), turns to (0, 2, 0) and rises to (0, 2, 1).
    near(mesh.positions, [0, 0, 1, 0, 2, 1, -1, 0, 1], "positions");
    assert.deepEqual(mesh.indices, [0, 1, 2]);
    assert.deepEqual(mesh.uvs, source.uvs);
    assert.notEqual(mesh.uvs, source.uvs);
  });

  test("carries normals by the inverse scale, then the rotation, renormalized", (): void => {
    const mesh: IAutoMovieMesh = transformMesh(triangle(), { scale: { x: 2, y: 1, z: 1 } });
    // (1, 1, 0) divided by (2, 1, 1) is (1/2, 1, 0), whose unit is (1, 2, 0) / sqrt(5).
    near(mesh.normals!.slice(3, 6), [1 / Math.sqrt(5), 2 / Math.sqrt(5), 0], "normal");
    near(mesh.normals!.slice(0, 3), [0, 0, 1], "flat normal");
  });

  test("reverses the winding under an odd number of mirrored axes", (): void => {
    assert.deepEqual(transformMesh(triangle(), { scale: { x: -1, y: 1, z: 1 } }).indices, [0, 2, 1]);
    assert.deepEqual(transformMesh(triangle(), { scale: { x: -1, y: -1, z: 1 } }).indices, [0, 1, 2]);
  });

  test("mirrors positions, normals and winding together and keeps the source chart", (): void => {
    const mesh: IAutoMovieMesh = transformMesh(
      { ...triangle(), normals: [1, 0, 0, 1, 0, 0, 1, 0, 0] },
      { scale: { x: -2, y: 3, z: 4 }, translation: { x: 2, y: 0, z: 0 } },
    );
    assert.deepStrictEqual(
      [mesh.positions, mesh.indices, mesh.normals, mesh.uvs],
      [[2, 0, 0, 0, 0, 0, 2, 3, 0], [0, 2, 1], [-1, 0, 0, -1, 0, 0, -1, 0, 0], triangle().uvs],
    );
  });

  test("keeps normal directions under a subnormal scale or subnormal components and zero normals at zero", (): void => {
    const axis: number[] = [1, 0, 0, 1, 0, 0, 1, 0, 0];
    assert.deepStrictEqual(transformMesh({ ...triangle(), normals: axis }, { scale: { x: Number.MIN_VALUE, y: 1, z: 1 } }).normals, axis);
    const tiny: number = Number.MIN_VALUE;
    // (tiny, tiny, 0) divided by (3, 1, 1) points along (1, 3, 0) / sqrt(10).
    const small: number[] | Float32Array = transformMesh({ ...triangle(), normals: [tiny, tiny, 0, tiny, tiny, 0, tiny, tiny, 0] }, { scale: { x: 3, y: 1, z: 1 } }).normals!;
    near(small.slice(0, 2), [1 / Math.sqrt(10), 3 / Math.sqrt(10)], "subnormal normal");
    assert.deepStrictEqual(transformMesh({ ...triangle(), normals: new Array<number>(9).fill(0) }, {}).normals, new Array<number>(9).fill(0));
  });

  test("keeps the further coordinate sets as arrays of its own", (): void => {
    const label: number[] = [0, 0, 0.5, 0, 0, 0.5];
    const mesh: IAutoMovieMesh = transformMesh({ ...triangle(), moreUvs: [label] }, { scale: { x: 2, y: 2, z: 2 } });
    assert.deepStrictEqual(mesh.moreUvs, [[0, 0, 0.5, 0, 0, 0.5]]);
    assert.notEqual(mesh.moreUvs![0], label);
    assert.equal("moreUvs" in transformMesh(triangle(), {}), false);
  });

  test("defaults to the identity and keeps absent normals and texture coordinates absent", (): void => {
    const mesh: IAutoMovieMesh = transformMesh({ ...triangle(), normals: null, uvs: null }, {});
    assert.deepEqual(mesh.positions, triangle().positions);
    assert.equal(mesh.normals, null);
    assert.equal(mesh.uvs, null);
  });

  test("returns the kinds of array it takes and refuses a placement past their numbers", (): void => {
    const typed: IAutoMovieMesh = {
      positions: Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0),
      normals: Float32Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1),
      uvs: Float32Array.of(0, 0, 1, 0, 0, 1),
      indices: Uint16Array.of(0, 1, 2),
      skin: null,
    };
    const mesh: IAutoMovieMesh = transformMesh(typed, { scale: { x: -2, y: 1, z: 1 }, translation: { x: 0, y: 0, z: 0.5 } });
    assert.deepStrictEqual(
      [mesh.positions, mesh.normals, mesh.uvs, mesh.indices],
      [Float32Array.of(0, 0, 0.5, -2, 0, 0.5, 0, 1, 0.5), Float32Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1), typed.uvs, Uint16Array.of(0, 2, 1)],
    );
    // 1e39 exceeds the largest binary32 value, 3.4e38, though a plain array holds it.
    const far = { translation: { x: 1e39, y: 0, z: 0 } };
    assert.equal(transformMesh(triangle(), far).positions[0], 1e39);
    assert.throws(() => transformMesh(typed, far), /^Error: mesh transform positions must remain finite$/);
  });

  test("refuses skinning, a non-unit rotation, a collapsed axis and an overflowing placement", (): void => {
    assert.throws(
      () => transformMesh({ ...triangle(), skin: { joints: [], weights: [], bones: [] } as unknown as IAutoMovieMesh["skin"] }, {}),
      /^Error: procedural mesh transform does not accept skinning$/,
    );
    assert.throws(() => transformMesh(triangle(), { rotation: { x: 0, y: 0, z: 0, w: 2 } }), /^Error: mesh transform rotation must be a unit quaternion$/);
    assert.throws(() => transformMesh(triangle(), { scale: { x: 1, y: 0, z: 1 } }), /^Error: mesh transform scale may not collapse an axis$/);
    assert.throws(() => transformMesh(triangle(), { scale: { x: 1e308, y: 1, z: 1 }, translation: { x: 1e308, y: 0, z: 0 } }), /^Error: mesh transform positions must remain finite$/);
  });
});
