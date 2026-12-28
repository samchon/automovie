import type {
  IAutoMovieExportError,
  IAutoMovieMesh,
  IAutoMovieModelPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createExportModel } from "../../test/export/createExportModel";
import type { IExternalAsset } from "./IExternalAsset";
import { decodeExternalAppearance } from "./decodeExternalAppearance";
import { readExternalAsset } from "./readExternalAsset";

/** One textured triangle on two placed nodes and on one whose parent shears it. */
function readTriangles(): IExternalAsset {
  const values: Float32Array = Float32Array.from([
    ...[0, 0, 0, 1, 0, 0, 0, 1, 0],
    ...[0, 0, 1, 0, 0, 1],
  ]);
  const texture = {
    index: 0,
    extensions: { KHR_texture_transform: { rotation: 0.5, scale: [2, 1] } },
  };
  const asset: IExternalAsset | string = readExternalAsset(
    new TextEncoder().encode(JSON.stringify({
      asset: { version: "2.0" },
      nodes: [
        { name: "left", mesh: 0, translation: [1, 0, 0] },
        { name: "right", mesh: 0, translation: [2, 0, 0] },
        { name: "wide", scale: [2, 1, 1], children: [3] },
        { name: "sheared", mesh: 0, rotation: [0, 0, Math.sin(0.25), Math.cos(0.25)] },
      ],
      // Two numbers for each vertex are no colour, which the primitive tells.
      meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1, COLOR_0: 1 }, material: 0 }] }],
      materials: [{ pbrMetallicRoughness: { baseColorTexture: texture } }],
      textures: [{ source: 0 }],
      images: [{ uri: "data:image/png;base64,iVBORw0KGgo=" }],
      buffers: [{
        uri: `data:application/octet-stream;base64,${Buffer.from(values.buffer).toString("base64")}`,
        byteLength: values.byteLength,
      }],
      bufferViews: [
        { buffer: 0, byteLength: 36 },
        { buffer: 0, byteOffset: 36, byteLength: 24 },
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
        { bufferView: 1, componentType: 5126, count: 3, type: "VEC2" },
      ],
    })),
    (): null => null,
  );
  if (typeof asset === "string") assert.fail(asset);
  return asset;
}

/** The parts that a model gets, with the addresses of what it is told. */
function show(asset: IExternalAsset): {
  readonly parts: readonly IAutoMovieModelPart[];
  readonly told: readonly string[];
} {
  const errors: IAutoMovieExportError[] = [];
  const decoded = decodeExternalAppearance(createExportModel(), "triangles.gltf", asset, errors, "model");
  return { parts: decoded!.selectedParts!, told: errors.map(({ path }): string => path) };
}

function meshOf({ geometry }: IAutoMovieModelPart): IAutoMovieMesh {
  assert.ok(geometry.type === "mesh");
  return geometry.mesh;
}

test("readExternalPrimitive decodes a mesh once for all nodes and models that show it", (): void => {
  const asset: IExternalAsset = readTriangles();
  const first = show(asset);
  const second = show(asset);
  const [left, right, sheared] = first.parts;
  assert.equal(first.parts.length, 3);
  assert.equal(left!.geometry, right!.geometry);
  assert.equal(second.parts[0]!.geometry, left!.geometry);
  assert.deepEqual(
    [left!, right!].map(({ transform }): number => transform!.translation.x),
    [1, 2],
  );
  // One material of its own carries the baked coordinates for every use.
  assert.deepEqual([...asset.materials.materials.keys()], ["__ext_mat_0", "__ext_mat_0_p0_0"]);
  for (const { material } of [...first.parts, ...second.parts])
    assert.equal(material, "__ext_mat_0_p0_0");
  assert.equal(meshOf(sheared!).moreUvs, meshOf(left!).moreUvs);
  // Each model is told what the primitive breaks, and only once.
  assert.deepEqual(first.told, ["model.meshes[0].primitives[0].attributes.COLOR_0"]);
  assert.deepEqual(second.told, first.told);
});

test("readExternalPrimitive leaves the shared vertices as they are where a node bakes its own", (): void => {
  const asset: IExternalAsset = readTriangles();
  const { parts } = show(asset);
  const [left, , sheared] = parts;
  assert.notEqual(meshOf(sheared!).positions, meshOf(left!).positions);
  assert.equal(sheared!.transform, null);
  assert.deepEqual([...meshOf(left!).positions], [0, 0, 0, 1, 0, 0, 0, 1, 0]);
  const wide: readonly number[] = [...meshOf(sheared!).positions];
  // The turn of 0.5 rad comes first and then the doubling along X.
  for (const [at, value] of [[3, 2 * Math.cos(0.5)], [4, Math.sin(0.5)], [6, -2 * Math.sin(0.5)]] as const)
    assert.ok(Math.abs(wide[at]! - value) < 1e-6);
});
