import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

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

  test("keeps the further coordinate sets every member carries", (): void => {
    const first: number[] = [0, 0, 0.5, 0, 0, 0.5];
    const second: number[] = [1, 1, 0.5, 1, 1, 0.5];
    const merged: IAutoMovieMesh = mergeMeshes([{ ...triangle(0), moreUvs: [first, first] }, { ...triangle(1), moreUvs: [second] }]);
    assert.deepEqual(merged.moreUvs, [[...first, ...second]]);
    assert.equal("moreUvs" in mergeMeshes([{ ...triangle(0), moreUvs: [first] }, triangle(1)]), false);
    assert.throws((): void => void mergeMeshes([{ ...triangle(0), moreUvs: [[0, 0]] }]), /every set/);
  });

  test("fills white colours and full relief for members without them", (): void => {
    const merged: IAutoMovieMesh = mergeMeshes([{ ...triangle(0), colors: [0, 0, 0, 0.5, 0.5, 0.5, 1, 0, 0], reliefWeights: [0, 0.5, 1] }, triangle(1)]);
    assert.deepEqual(merged.colors, [0, 0, 0, 0.5, 0.5, 0.5, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
    assert.deepEqual(merged.reliefWeights, [0, 0.5, 1, 1, 1, 1]);
  });

  test("merges arrays past the argument-spread limit and an empty list", (): void => {
    const vertexCount: number = 48_004;
    const large: IAutoMovieMesh = {
      positions: Array<number>(vertexCount * 3).fill(0),
      normals: null,
      uvs: null,
      indices: Array<number>(216_000).fill(vertexCount - 1),
      skin: null,
    };
    const result: IAutoMovieMesh = mergeMeshes([large, triangle(0)]);
    assert.equal(result.positions.length, (vertexCount + 3) * 3);
    assert.equal(result.indices!.length, 216_003);
    assert.deepEqual(result.indices!.slice(-4), [vertexCount - 1, vertexCount, vertexCount + 1, vertexCount + 2]);
    assert.equal(result.normals, null);
    assert.equal(result.uvs, null);
    assert.deepEqual(mergeMeshes([]).positions, []);
  });

  test("returns typed streams for typed members and plain ones where a member is plain", (): void => {
    const typed = (z: number): IAutoMovieMesh => ({
      positions: Float32Array.from(triangle(z).positions),
      normals: Float32Array.from(triangle(z).normals!),
      uvs: Float32Array.from(triangle(z).uvs!),
      moreUvs: [Float32Array.of(0.25, 0, 0.5, 0, 0, 1)],
      reliefWeights: Float32Array.of(0, 0.5, 1),
      indices: Uint32Array.of(0, 1, 2),
      skin: null,
    });
    const colors: Float32Array = Float32Array.of(0, 0, 0, 0.5, 0.5, 0.5, 1, 0, 0);
    const merged: IAutoMovieMesh = mergeMeshes([{ ...typed(0), colors }, { ...typed(1), indices: null }]);
    assert.deepStrictEqual(merged.positions, Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1));
    assert.deepStrictEqual(merged.normals, Float32Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1));
    assert.deepStrictEqual(merged.uvs, Float32Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1));
    assert.deepStrictEqual(merged.moreUvs, [Float32Array.of(0.25, 0, 0.5, 0, 0, 1, 0.25, 0, 0.5, 0, 0, 1)]);
    assert.deepStrictEqual(merged.colors, Float32Array.of(0, 0, 0, 0.5, 0.5, 0.5, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1));
    assert.deepStrictEqual(merged.reliefWeights, Float32Array.of(0, 0.5, 1, 0, 0.5, 1));
    assert.deepStrictEqual(merged.indices, Uint16Array.of(0, 1, 2, 3, 4, 5));
    // One tenth has no exact binary32 value, so a plain member keeps the whole stream plain.
    const mixed: IAutoMovieMesh = mergeMeshes([typed(0), triangle(0.1)]);
    assert.deepStrictEqual(mixed.positions, [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0.1, 1, 0, 0.1, 0, 1, 0.1]);
    assert.deepStrictEqual(mixed.indices, [0, 1, 2, 3, 4, 5]);
  });

  test("widens typed indices once a vertex has the number 65,535", (): void => {
    const cloud = (vertices: number): IAutoMovieMesh => ({
      positions: new Float32Array(3 * vertices), normals: null, uvs: null,
      indices: Uint16Array.of(0, 1, 2), skin: null,
    });
    assert.deepStrictEqual(mergeMeshes([cloud(65_532), cloud(3)]).indices, Uint16Array.of(0, 1, 2, 65_532, 65_533, 65_534));
    assert.deepStrictEqual(mergeMeshes([cloud(65_533), cloud(3)]).indices, Uint32Array.of(0, 1, 2, 65_533, 65_534, 65_535));
  });

  test("refuses a member index past its own vertices", (): void => {
    assert.throws(() => mergeMeshes([{ ...triangle(0), indices: [0, 1, 3] }]), /indexes a vertex/);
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

test("merging an empty table and a sparse run preserves the used source IDs", () => {
  const last: number = Number.MAX_SAFE_INTEGER;
  const empty: IAutoMovieMesh = {
    positions: [], indices: [], normals: null, uvs: null, skin: null,
    physicalVertices: { sources: [], vertices: [] },
  };
  const mesh: IAutoMovieMesh = {
    ...triangle(0),
    physicalVertices: {
      sources: [
        { domain: "unused", id: 8 },
        { domain: "surface", id: last - 1 },
        { domain: "surface", id: last },
      ],
      vertices: [2, 1, null],
    },
  };
  assert.deepEqual(mergeMeshes([empty, mesh]).physicalVertices, {
    sources: [{ domain: "surface", id: last }, { domain: "surface", id: last - 1 }],
    vertices: [0, 1, null],
  });
  empty.physicalVertices!.sources.push({ domain: "unused", id: 0, count: 0 });
  assert.throws(() => mergeMeshes([empty, mesh]), /physicalVertices/);
});
